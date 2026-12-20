import express from 'express';
import Joi from 'joi';
import authController from '../controllers/authController.js';
import validateData from '../middlewares/validateData.js';
import { loginSchema } from '../validators/authValidator.js';
import authentication from '../middlewares/authentication.js';
import { authRateLimit,trustedOrigin,newPasswordValid } from '../config/authSecurity.js';

const router = express.Router();

router.use((req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(req.get('origin')&&!trustedOrigin(req))return res.status(403).json({status:'failed',message:'Origin aplikasi tidak diizinkan'});
  next();
});
router.post('/login', validateData(loginSchema),authRateLimit('login'),authController.login.bind(authController));
router.get('/me',authentication,authController.me.bind(authController));
router.post('/logout',authentication,authController.logout.bind(authController));
router.post('/change-password',authentication,validateData(Joi.object({
  current_password:Joi.string().max(72,'utf8').required(),
  new_password:Joi.string().custom((value,helpers)=>newPasswordValid(value)?value:helpers.error('any.invalid')).required().messages({'any.invalid':'Password minimal 15 karakter dan maksimal 72 byte UTF-8'}),
})),authRateLimit('password'),authController.changePassword.bind(authController));

export default router;
