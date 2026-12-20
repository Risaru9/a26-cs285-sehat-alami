import { createHmac } from 'node:crypto';
import authModel from '../models/authModel.js';
import AppError from '../utils/AppError.js';

export const sessionSeconds = 3600;
export const jwtOptions = { algorithm:'HS256',issuer:'sehat-alami',audience:'sehat-alami-api' };
export const production = () => process.env.NODE_ENV==='production';
export const cookieName = () => production()?'__Host-sehat_session':'sehat_session';
export const cookieOptions = () => ({httpOnly:true,secure:production(),sameSite:'strict',path:'/'});
export const allowedOrigins = () => process.env.APP_ORIGIN ? [process.env.APP_ORIGIN] : production() ? [] : [
  'http://127.0.0.1:5178','http://localhost:5178','http://127.0.0.1:5173','http://localhost:5173'
];
export const trustedOrigin = req => allowedOrigins().includes(req.get('origin'));
export const newPasswordValid = value => typeof value==='string' && [...value].length>=15 && Buffer.byteLength(value,'utf8')<=72;
export const rateKey = (scope,value) => scope+':'+createHmac('sha256',process.env.JWT_SECRET).update(value).digest('hex');

export function validateAuthConfig() {
  if(Buffer.byteLength(process.env.JWT_SECRET||'')<32) throw new Error('JWT_SECRET harus memiliki minimal 32 byte acak');
  if(production() && (!process.env.APP_ORIGIN || new URL(process.env.APP_ORIGIN).protocol!=='https:' || new URL(process.env.APP_ORIGIN).origin!==process.env.APP_ORIGIN))
    throw new Error('APP_ORIGIN wajib berupa origin HTTPS aplikasi');
  if(production() && process.env.LOCAL_INTEGRATION_DB==='true') throw new Error('Database integrasi lokal tidak boleh digunakan sebagai database produksi');
  if(process.env.TRUST_PROXY_HOPS&&!/^[1-3]$/.test(process.env.TRUST_PROXY_HOPS)) throw new Error('TRUST_PROXY_HOPS harus sesuai jumlah reverse proxy (1 sampai 3)');
}

export function authRateLimit(kind) {
  return async (req,res,next) => {
    const limits=kind==='ai'?[[rateKey('ai-account',String(req.user.id)),30]]:[[rateKey(kind+'-ip',req.ip||req.socket.remoteAddress||'unknown'),kind==='login'?80:20]];
    if(kind==='login') limits.push([rateKey('login-account',req.body.username.toLowerCase()),5]);
    if(kind==='password')limits.push([rateKey('password-account',String(req.user.id)),5]);
    for(const [key,max] of limits){
      const result=await authModel.consumeRateLimit(key,600);
      if(result.attempts>max){
        res.set('Retry-After',String(result.retry_after));
        throw new AppError(kind==='ai'?'Terlalu banyak permintaan AI. Coba lagi setelah 10 menit.':'Terlalu banyak percobaan. Coba lagi setelah 10 menit.',429,kind==='ai'?'AI_RATE_LIMIT':'AUTH_RATE_LIMIT');
      }
    }
    next();
  };
}
