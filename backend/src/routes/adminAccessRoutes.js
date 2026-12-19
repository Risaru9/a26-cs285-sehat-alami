import express from 'express';
import Joi from 'joi';
import bcrypt from 'bcryptjs';
import {createHash,randomBytes} from 'node:crypto';
import pool from '../config/database.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import {authRateLimit,newPasswordValid,trustedOrigin} from '../config/authSecurity.js';
import {isPositiveBigIntId} from '../validators/commonValidator.js';
import AppError from '../utils/AppError.js';

const router=express.Router();
const owner=authorization('owner');
const usernameSchema=Joi.string().trim().lowercase().alphanum().min(3).max(50).required();
const emailSchema=Joi.string().trim().lowercase().email({tlds:{allow:false}}).max(120).required();
const hash=code=>createHash('sha256').update(code).digest('hex');
const ok=(res,data,status=200)=>res.status(status).json({status:'success',data});
const checkedId=id=>{if(!isPositiveBigIntId(id))throw new AppError('ID tidak valid',400,'INVALID_ID');return id;};
const invalidInvitation=()=>new AppError('Undangan tidak valid, kedaluwarsa, atau sudah digunakan. Hubungi Owner.',403,'INVITATION_INVALID');

router.post('/auth/register',validateData(Joi.object({
  username:usernameSchema,email:emailSchema,name:Joi.string().trim().min(1).max(100).required(),
  password:Joi.string().custom((value,helpers)=>newPasswordValid(value)?value:helpers.error('any.invalid')).required().messages({'any.invalid':'Password minimal 15 karakter dan maksimal 72 byte UTF-8'}),
  invitation_code:Joi.string().trim().pattern(/^[A-Za-z0-9_-]{32}$/).required(),
  role:Joi.string().valid('admin').optional(),
})),authRateLimit('register'),async(req,res)=>{
  if(req.get('origin')&&!trustedOrigin(req))throw new AppError('Origin aplikasi tidak diizinkan',403,'ORIGIN_INVALID');
  const {name,username,email,password,invitation_code}=req.body;
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['admin-invite:'+username]);
    const {rows:[invitation]}=await client.query(`SELECT id,username,email FROM admin_invitations
      WHERE code_hash=$1 AND expires_at>now() AND revoked_at IS NULL AND used_at IS NULL FOR UPDATE`,[hash(invitation_code)]);
    if(!invitation||invitation.username!==username||invitation.email!==email)throw invalidInvitation();
    const {rows:[user]}=await client.query(`INSERT INTO users(name,username,password,role,profile_email)
      VALUES($1,$2,$3,'admin',$4) RETURNING id,name,username,role`,[name,username,await bcrypt.hash(password,12),email]);
    await client.query('UPDATE admin_invitations SET used_at=now(),used_by=$2 WHERE id=$1',[invitation.id,user.id]);
    await client.query('COMMIT');
    ok(res,user,201);
  }catch(error){
    await client.query('ROLLBACK');
    if(error.code==='23505')throw invalidInvitation();
    throw error;
  }finally{client.release();}
});

router.get('/admin-access',authentication,owner,async(_req,res)=>{
  const [admins,invitations]=await Promise.all([
    pool.query("SELECT id,name,username,profile_email AS email,is_active FROM users WHERE role='admin' ORDER BY name,id"),
    pool.query(`SELECT id,username,email,created_at,expires_at,used_at,revoked_at,
      CASE WHEN used_at IS NOT NULL THEN 'used' WHEN revoked_at IS NOT NULL THEN 'revoked'
      WHEN expires_at<=now() THEN 'expired' ELSE 'pending' END AS status FROM admin_invitations ORDER BY id DESC LIMIT 100`),
  ]);
  ok(res,{admins:admins.rows,invitations:invitations.rows});
});

router.post('/admin-access/invitations',authentication,owner,validateData(Joi.object({username:usernameSchema,email:emailSchema})),async(req,res)=>{
  const {username,email}=req.body;
  const code=randomBytes(24).toString('base64url');
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',['admin-invite:'+username]);
    const existing=await client.query('SELECT 1 FROM users WHERE lower(username)=$1',[username]);
    if(existing.rows.length)throw new AppError('Username sudah terdaftar. Kelola akun yang tersedia.',409,'DUPLICATE_USERNAME');
    await client.query('UPDATE admin_invitations SET revoked_at=now() WHERE username=$1 AND used_at IS NULL AND revoked_at IS NULL',[username]);
    const {rows:[invitation]}=await client.query(`INSERT INTO admin_invitations(code_hash,username,email,created_by,expires_at)
      VALUES($1,$2,$3,$4,now()+interval '24 hours') RETURNING id,username,email,expires_at`,[hash(code),username,email,req.user.id]);
    await client.query('COMMIT');
    ok(res,{...invitation,code},201);
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
});

router.delete('/admin-access/invitations/:id',authentication,owner,async(req,res)=>{
  const {rows:[invitation]}=await pool.query(`UPDATE admin_invitations SET revoked_at=now()
    WHERE id=$1 AND used_at IS NULL AND revoked_at IS NULL AND expires_at>now() RETURNING id`,[checkedId(req.params.id)]);
  if(!invitation)throw new AppError('Undangan sudah tidak aktif',409,'INVITATION_INACTIVE');
  ok(res,invitation);
});

router.patch('/admin-access/users/:id',authentication,owner,validateData(Joi.object({is_active:Joi.boolean().required()})),async(req,res)=>{
  const client=await pool.connect();
  try{
    await client.query('BEGIN');
    const {rows:[user]}=await client.query("UPDATE users SET is_active=$2,updated_at=now() WHERE id=$1 AND role='admin' RETURNING id,is_active",[checkedId(req.params.id),req.body.is_active]);
    if(!user)throw new AppError('Akun Admin tidak ditemukan',404,'NOT_FOUND');
    if(!user.is_active)await client.query('UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[user.id]);
    await client.query('COMMIT');
    ok(res,user);
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
});

export default router;
