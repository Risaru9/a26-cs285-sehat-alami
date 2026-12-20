import jwt from 'jsonwebtoken';
import authModel from '../models/authModel.js';
import {cookieName,jwtOptions,trustedOrigin} from '../config/authSecurity.js';
import {isPositiveBigIntId} from '../validators/commonValidator.js';

const authentication = async (req, res, next) => {
  const authorization = req.headers.authorization;
  const cookie=(req.headers.cookie||'').split(';').map(value=>value.trim()).find(value=>value.startsWith(cookieName()+'='));
  const bearer=typeof authorization==='string'&&/^Bearer [^\s]+$/.test(authorization);
  const token=bearer?authorization.slice(7):cookie?.slice(cookieName().length+1);
  res.set('Cache-Control','no-store');
  const unauthorized=()=>res.status(401).json({status:'failed',message:'Sesi tidak valid atau sudah kedaluwarsa. Silakan masuk kembali.'});
  if(!token) return unauthorized();
  if(!bearer&&!['GET','HEAD','OPTIONS'].includes(req.method)&&!trustedOrigin(req))
    return res.status(403).json({status:'failed',message:'Origin aplikasi tidak diizinkan'});
  let decoded;
  try {
    decoded=jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256'],issuer:jwtOptions.issuer,audience:jwtOptions.audience});
  }catch{return unauthorized();}
  if(!Number.isFinite(decoded.exp)||!isPositiveBigIntId(String(decoded.id))||!/^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(decoded.jti||'')) return unauthorized();
  const user=await authModel.getActiveSession(decoded.jti,String(decoded.id));
  if(!user)return unauthorized();
  req.user=user;
  req.authSessionId=decoded.jti;
  return next();
};

export default authentication;
