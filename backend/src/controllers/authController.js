import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import authModel from '../models/authModel.js';
import { cookieName,cookieOptions,jwtOptions,rateKey,sessionSeconds,trustedOrigin } from '../config/authSecurity.js';
import pool from '../config/database.js';
import AppError from '../utils/AppError.js';

const dummyHash=bcrypt.hashSync('unknown-account-dummy-password',12);

class AuthController {
  async login(req, res) {
    const { username, password } = req.body;
    const browser=req.body.session_mode==='browser';
    if(browser && !trustedOrigin(req)) return res.status(403).json({status:'failed',message:'Origin aplikasi tidak diizinkan'});

    const user = await authModel.getUserByUsername(username);
    const passwordMatch=await bcrypt.compare(password,user?.is_active?user.password:dummyHash);
    if (!user || !user.is_active || !passwordMatch) {
      return res.status(401).json({
        status: 'failed',
        message: 'Username atau password salah',
      });
    }

    const sessionId=randomUUID();
    const expiresAt=new Date(Date.now()+sessionSeconds*1000);
    const accessToken = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        ...jwtOptions, jwtid:sessionId, expiresIn:sessionSeconds,
      }
    );

    if(!await authModel.createSession(sessionId,user.id,expiresAt,user.password)){
      return res.status(401).json({status:'failed',message:'Username atau password salah'});
    }
    await authModel.clearRateLimit(rateKey('login-account',username.toLowerCase()));
    if(browser) res.cookie(cookieName(),accessToken,{...cookieOptions(),maxAge:sessionSeconds*1000});
    return res.status(200).json({
      status: 'success',
      message: 'Login berhasil',
      data: {
        ...(browser?{}:{accessToken}),expiresAt:expiresAt.toISOString(),
        user: {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
        },
      },
    });
  }

  me(req,res){
    const {id,name,username,role,expires_at}=req.user;
    return res.json({status:'success',data:{user:{id,name,username,role},expiresAt:expires_at}});
  }

  async logout(req,res){
    await authModel.revokeSession(req.authSessionId);
    res.clearCookie(cookieName(),cookieOptions());
    return res.json({status:'success',message:'Sesi berhasil diakhiri',data:{}});
  }

  async changePassword(req,res){
    const {current_password,new_password}=req.body;
    const user=await authModel.getUserByUsername(req.user.username);
    if(!user||!await bcrypt.compare(current_password,user.password))throw new AppError('Password saat ini salah',403,'PASSWORD_INVALID');
    if(current_password===new_password)throw new AppError('Pilih password baru yang berbeda',400,'PASSWORD_UNCHANGED');
    const newHash=await bcrypt.hash(new_password,12);
    const client=await pool.connect();
    try{
      await client.query('BEGIN');
      const changed=await client.query('UPDATE users SET password=$1,updated_at=now() WHERE id=$2 AND password=$3 AND is_active=true',[newHash,user.id,user.password]);
      if(!changed.rowCount)throw new AppError('Status akun berubah. Silakan masuk kembali.',409,'ACCOUNT_CHANGED');
      await client.query('UPDATE auth_sessions SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL',[user.id]);
      await client.query('COMMIT');
      res.clearCookie(cookieName(),cookieOptions());
      return res.json({status:'success',message:'Password diperbarui. Silakan masuk kembali.',data:{}});
    }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
  }
}

export default new AuthController();
