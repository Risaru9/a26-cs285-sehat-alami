import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../src/config/database.js';
import {newPasswordValid} from '../src/config/authSecurity.js';

const client=await pool.connect();
try{
  const {RESET_USERNAME,RESET_PASSWORD}=process.env;
  if(!RESET_USERNAME||!newPasswordValid(RESET_PASSWORD))throw new Error('Isi RESET_USERNAME dan password baru minimal 15 karakter, maksimal 72 byte UTF-8.');
  await client.query('BEGIN');
  const {rows:[user]}=await client.query('UPDATE users SET password=$2,updated_at=now() WHERE username=$1 RETURNING id',[RESET_USERNAME,await bcrypt.hash(RESET_PASSWORD,12)]);
  if(!user)throw new Error('Akun tidak ditemukan');
  await client.query('UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[user.id]);
  await client.query('COMMIT');
  console.log('Password diperbarui dan seluruh sesi sebelumnya diakhiri.');
}catch(error){await client.query('ROLLBACK');console.error('Reset gagal:',error.message);process.exitCode=1;}
finally{client.release();await pool.end();}
