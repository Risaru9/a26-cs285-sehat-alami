import express from 'express';
import authController from '../controllers/authController.js';
import validateData from '../middlewares/validateData.js';
import { loginSchema } from '../validators/authValidator.js';

const router = express.Router();

router.post('/login', validateData(loginSchema), authController.login.bind(authController));

export default router;