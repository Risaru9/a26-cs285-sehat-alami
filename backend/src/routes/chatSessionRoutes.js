import express from 'express';
import chatSessionController from '../controllers/chatSessionController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import Joi from 'joi';
import { sendMessageSchema } from '../validators/chatValidator.js';
import {authRateLimit} from '../config/authSecurity.js';
import { requireAiServices } from '../config/deployment.js';

const router = express.Router();
const createSessionSchema = Joi.object({
  session_title: Joi.string().trim().max(150).allow('', null),
});

router.use(authentication);
router.use(authorization('admin', 'owner'));

router.get('/', chatSessionController.list.bind(chatSessionController));
router.post(
  '/',
  validateData(createSessionSchema),
  chatSessionController.create.bind(chatSessionController)
);
router.post(
  '/messages',
  requireAiServices,
  validateData(sendMessageSchema),
  authRateLimit('ai'),
  chatSessionController.sendMessage.bind(chatSessionController)
);
router.get(
  '/:sessionId/messages',
  chatSessionController.getMessages.bind(chatSessionController)
);

export default router;
