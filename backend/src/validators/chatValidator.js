import Joi from 'joi';
import { databaseIdSchema } from './commonValidator.js';

const sendMessageSchema = Joi.object({
  session_id: databaseIdSchema.required(),

  question: Joi.string()
    .trim()
    .min(1)
    .max(400)
    .required(),
});

export {
  sendMessageSchema,
};