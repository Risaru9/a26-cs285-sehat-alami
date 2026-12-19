import fs from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import pool from '../src/config/database.js';
const rows=JSON.parse(await fs.readFile(process.argv[2],'utf8'));
const client=await pool.connect();
const patients=new Map(), services=new Map();
const txt=(v)=>v?.trim()||null;
const number=(v)=>v && Number.isFinite(Number(v))?Math.round(Number(v)):null;
try{
  await client.query('BEGIN');
  const existing=await client.query('SELECT COUNT(*)::int AS total FROM patients');
  if(existing.rows[0].total) throw Error('Seed hanya untuk database kosong.');
  const hash=await bcrypt.hash(process.env.LOCAL_ACCOUNT_PASSWORD,12);
  const user=await client.query("INSERT INTO users(name,username,password,role) VALUES ('Admin Sehat Alami','admin', $1,'admin'),('Owner Sehat Alami','owner',$1,'owner') RETURNING id,role",[hash]);
  const admin=user.rows.find(r=>r.role==='admin').id;
  for(const row of rows.sort((a,b)=>a.tgl.localeCompare(b.tgl))){
    if(!patients.has(row.nomor_rm)){
      const result=await client.query(`INSERT INTO patients(patient_code,name,gender,address,occupation,source_age,created_at)
      VALUES($1,$2,$3,$4,$5,$6,$7::date::timestamp AT TIME ZONE 'Asia/Jakarta') RETURNING id`,[row.nomor_rm,txt(row.nama_lengkap)||'Pelanggan '+row.nomor_rm,txt(row.jenis_kelamin),txt(row.alamat),txt(row.pekerjaan),number(row.umur),row.tgl]);
      patients.set(row.nomor_rm,result.rows[0].id);
    }
    const service=txt(row.nama_layanan);
    if(service&&!services.has(service)){
      const duration=service.match(/(\d+) Menit/i);
      const result=await client.query('INSERT INTO services(service_name,duration_minutes) VALUES($1,$2) RETURNING id',[service,duration?Number(duration[1]):null]);
      services.set(service,result.rows[0].id);
    }
    const serviceId=services.get(service)||null;
    const result=await client.query(`INSERT INTO medical_records(record_code,patient_id,service_id,recorded_by,service_date,record_status,notes,created_at)
      VALUES($1,$2,$3,$4,$5,'completed','Impor riwayat kunjungan DS; kolom yang tidak tersedia dibiarkan kosong.',$5::date::timestamp AT TIME ZONE 'Asia/Jakarta') RETURNING id`,
      ['RM-'+row.nomor_rm.slice(3)+'-'+row.tgl.replaceAll('-',''),patients.get(row.nomor_rm),serviceId,admin,row.tgl]);
    const id=result.rows[0].id;
    const pain=number(row.tingkat_nyeri);
    if(txt(row.keluhan_utama)||txt(row.sejak_kapan_keluhan_dirasakan)||pain!==null||txt(row.riwayat_terapi_sebelumnya)){
      await client.query('INSERT INTO medical_record_anamnesis(medical_record_id,main_complaint,complaint_duration,pain_level,previous_therapy_history) VALUES($1,$2,$3,$4,$5)',[id,txt(row.keluhan_utama),txt(row.sejak_kapan_keluhan_dirasakan),pain!==null&&pain>=0&&pain<=10?pain:null,txt(row.riwayat_terapi_sebelumnya)]);
    }
    if(txt(row.jenis_terapi)){
      await client.query('INSERT INTO medical_record_treatments(medical_record_id,service_id,therapy_type) VALUES($1,$2,$3)',[id,serviceId,txt(row.jenis_terapi)]);
    }
  }
  await client.query('COMMIT');
  console.log('Imported',patients.size,'patients,',rows.length,'completed visits,',services.size,'service names. No bookings inferred.');
}catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();await pool.end();}
