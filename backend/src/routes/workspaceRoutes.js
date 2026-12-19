import express from 'express';
import Joi from 'joi';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import { createPatientSchema } from '../validators/patientValidator.js';
import { dateOnlySchema, isPositiveBigIntId } from '../validators/commonValidator.js';
import AppError from '../utils/AppError.js';
import { readPredictionSnapshot, runPredictionSnapshot, evaluatePredictionSnapshot } from '../services/predictionService.js';
import { summaryFor } from '../services/operationalSummary.js';
import chatService from '../services/chatService.js';

const router = express.Router();
const admin = authorization('admin');
const allowed = authorization('admin', 'owner');
const ok = (res, data, status = 200) => res.status(status).json({ status: 'success', data });
const checkId = (id) => {
  if (!isPositiveBigIntId(String(id))) throw new AppError('ID tidak valid', 400, 'INVALID_ID');
  return id;
};
const requireRow = (row, message = 'Data tidak ditemukan') => {
  if (!row) throw new AppError(message, 404, 'NOT_FOUND');
  return row;
};

router.post('/auth/register', validateData(Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  username: Joi.string().trim().alphanum().min(3).max(50).required(),
  email: Joi.string().email({ tlds: { allow: false } }).max(120).allow(''),
  password: Joi.string().min(8).max(72).required(),
  role: Joi.string().valid('admin', 'owner').required(),
  invitation_code: Joi.string().required(),
})), async (req, res) => {
  const { name, username, email, password, role, invitation_code } = req.body;
  const expected = process.env.REGISTRATION_CODE;
  if (!expected || invitation_code !== expected) throw new AppError('Kode undangan tidak valid', 403, 'INVITATION_REQUIRED');
  try {
    const result = await pool.query(
      'INSERT INTO users(name,username,password,role,profile_email) VALUES($1,$2,$3,$4,$5) RETURNING id,name,username,role',
      [name, username.toLowerCase(), await bcrypt.hash(password, 12), role, email || null]
    );
    return ok(res, result.rows[0], 201);
  } catch (error) {
    if (error.code === '23505') throw new AppError('Username sudah digunakan', 409, 'DUPLICATE_USERNAME');
    throw error;
  }
});

router.use(authentication);
router.use(allowed);
router.get('/services', async (_req, res) => ok(res, (await pool.query(
  'SELECT id,service_name,description,price,duration_minutes FROM services WHERE is_active ORDER BY service_name'
)).rows));

router.get('/profile', async (req, res) => {
  const result = await pool.query('SELECT id,name,username,role,profile_email,profile_phone,timezone,notifications,avatar_data FROM users WHERE id=$1', [req.user.id]);
  ok(res, requireRow(result.rows[0]));
});
router.put('/profile', validateData(Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow('').max(120),
  phone: Joi.string().max(32).allow(''),
  timezone: Joi.string().valid('WIB','WITA','WIT').required(),
  notifications: Joi.boolean().required(),
  photo: Joi.string().max(1400000).pattern(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/).allow(''),
})), async (req, res) => {
  const { name,email,phone,timezone,notifications,photo } = req.body;
  const result = await pool.query(
    'UPDATE users SET name=$1,profile_email=$2,profile_phone=$3,timezone=$4,notifications=$5,avatar_data=$6,updated_at=now() WHERE id=$7 RETURNING id,name,username,role,profile_email,profile_phone,timezone,notifications,avatar_data',
    [name,email || null,phone || null,timezone,notifications,photo || null,req.user.id]
  );
  ok(res, requireRow(result.rows[0]));
});

// Directory: operational patient fields plus latest service and booking. Clinical notes stay in medical endpoints.
router.get('/directory', admin, async (_req, res) => {
  const { rows } = await pool.query(`
    SELECT p.id,p.patient_code,p.name,p.phone,p.address,p.birth_date::text,p.gender,p.occupation,p.source_age,
      latest.service_name,latest.service_date::text AS last_visit,
      b.booking_date::text,b.booking_time,b.service_id
    FROM patients p
    LEFT JOIN LATERAL (
      SELECT s.service_name,m.service_date FROM medical_records m
      LEFT JOIN services s ON s.id=m.service_id
      WHERE m.patient_id=p.id AND m.record_status='completed'
      ORDER BY m.service_date DESC,m.id DESC LIMIT 1
    ) latest ON true
    LEFT JOIN LATERAL (SELECT booking_date,booking_time,service_id FROM bookings WHERE patient_id=p.id ORDER BY booking_date DESC,booking_time DESC LIMIT 1) b ON true
    ORDER BY p.name,p.id
  `);
  ok(res, rows);
});
router.put('/patients/:id', admin, validateData(createPatientSchema), async (req,res) => {
  const id=checkId(req.params.id);
  const {name,birth_date,gender,phone,address,occupation,notes}=req.body;
  const {rows}=await pool.query(
    'UPDATE patients SET name=$1,birth_date=COALESCE($2,birth_date),gender=COALESCE($3,gender),phone=$4,address=$5,occupation=COALESCE($6,occupation),notes=COALESCE($7,notes),updated_at=now() WHERE id=$8 RETURNING id,patient_code,name,birth_date::text,gender,phone,address,occupation,source_age',
    [name,birth_date || null,gender || null,phone || null,address || null,occupation || null,notes || null,id]
  );
  ok(res,{patient:requireRow(rows[0])});
});
router.delete('/patients/:id', admin, async(req,res)=>{
  const id=checkId(req.params.id);
  try {
    const {rows}=await pool.query('DELETE FROM patients p WHERE p.id=$1 AND NOT EXISTS(SELECT 1 FROM medical_records WHERE patient_id=p.id) AND NOT EXISTS(SELECT 1 FROM bookings WHERE patient_id=p.id) RETURNING id',[id]);
    if(!rows.length) throw new AppError('Pasien tidak ditemukan atau memiliki riwayat',409,'PATIENT_LINKED');
    ok(res,requireRow(rows[0]));
  } catch(error) {
    if(error.code==='23503') throw new AppError('Pasien memiliki riwayat yang harus dipertahankan',409,'PATIENT_LINKED');
    throw error;
  }
});

// Atomic booking edit; existing FS routes still handle create, attendance and cancellation.
router.put('/bookings/:id', admin, validateData(Joi.object({
  booking_date: dateOnlySchema.required(),
  booking_time: Joi.string().pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/).required(),
  service_id: Joi.alternatives().try(Joi.string().pattern(/^\d+$/),Joi.number().integer().positive()).allow(null),
  complaint: Joi.string().allow('',null).max(2000),
  booking_source: Joi.string().valid('whatsapp','direct').allow(null,''),
})), async(req,res)=>{
  const id=checkId(req.params.id);
  const { booking_date,booking_time,service_id,complaint,booking_source }=req.body;
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const {rows}=await client.query(`
      UPDATE bookings SET booking_date=$1,booking_time=$2,service_id=$3,complaint=$4,booking_source=$5,updated_at=now()
      WHERE id=$6 AND booking_status='scheduled' RETURNING id
    `,[booking_date,booking_time,service_id||null,complaint||null,booking_source||null,id]);
    requireRow(rows[0],'Booking tidak ditemukan atau sudah selesai');
    await client.query("UPDATE booking_reminders SET status='cancelled',updated_at=now() WHERE booking_id=$1 AND status='pending'",[id]);
    await client.query(`
      INSERT INTO booking_reminders (booking_id,reminder_type,scheduled_at,status)
      SELECT id,'before_30_minutes',((booking_date+booking_time) AT TIME ZONE 'Asia/Jakarta')-interval '30 minutes','pending'
      FROM bookings WHERE id=$1 AND ((booking_date+booking_time) AT TIME ZONE 'Asia/Jakarta')-interval '30 minutes'>now()
      ON CONFLICT (booking_id,reminder_type,scheduled_at) DO UPDATE SET status='pending',sent_at=NULL,error_message=NULL,updated_at=now()
      WHERE booking_reminders.status='cancelled'
    `,[id]);
    await client.query('COMMIT');
    ok(res,rows[0]);
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
});

router.get('/dashboard/trend', async(req,res)=>{
  const {error,value}=Joi.object({date_from:dateOnlySchema.required(),date_to:dateOnlySchema.required()}).validate(req.query);
  if(error || value.date_from>value.date_to) throw new AppError('Rentang tanggal tidak valid',400,'INVALID_DATE');
  const {rows}=await pool.query(`
    SELECT day::date::text AS date,COUNT(m.id)::int AS completed_visits
    FROM generate_series($1::date,$2::date,interval '1 day') day
    LEFT JOIN medical_records m ON m.service_date=day::date AND m.record_status='completed'
    GROUP BY day ORDER BY day
  `,[value.date_from,value.date_to]);
  ok(res,rows);
});
router.get('/dashboard/analysis', async(req,res)=>{
  const {error,value}=Joi.object({date_from:dateOnlySchema.required(),date_to:dateOnlySchema.required()}).validate(req.query);
  if(error || value.date_from>value.date_to) throw new AppError('Rentang tanggal tidak valid',400,'INVALID_DATE');
  ok(res,await summaryFor(value.date_from,value.date_to));
});
router.get('/dashboard/coverage', async(_req,res)=>{
  const {rows}=await pool.query("SELECT MIN(service_date)::text AS first_date,MAX(service_date)::text AS last_date,COUNT(*)::int AS completed_visits,COUNT(DISTINCT patient_id)::int AS unique_patients FROM medical_records WHERE record_status='completed'");
  ok(res,rows[0]);
});
router.post('/dashboard/insights', async(_req,res)=>{
  const {result,context}=await chatService.generateAnswer({question:'Bagaimana performa bisnis bulan ini dan apa yang perlu diprioritaskan?'});
  ok(res,{...result,generated_at:context.generated_at});
});

// The dashboard and chatbot consume the same stored prediction snapshot.
function predictionForRole(result, role) {
  if(role==='owner') result.patients=result.patients.map(({phone,...row})=>row);
  return result;
}
router.get('/predictions', async(req,res)=>{
  ok(res,predictionForRole(await readPredictionSnapshot(req.query.reference_date),req.user.role));
});
router.post('/predictions/run', validateData(Joi.object({reference_date:dateOnlySchema.required()})), async(req,res)=>{
  ok(res,predictionForRole(await runPredictionSnapshot(req.body.reference_date),req.user.role));
});
router.post('/predictions/evaluate', validateData(Joi.object({
  run_id:Joi.string().pattern(/^[1-9][0-9]{0,18}$/).required(),
  observed_through:dateOnlySchema.required(),
})), async(req,res)=>{
  ok(res,predictionForRole(await evaluatePredictionSnapshot(checkId(req.body.run_id),req.body.observed_through),req.user.role));
});
export default router;
