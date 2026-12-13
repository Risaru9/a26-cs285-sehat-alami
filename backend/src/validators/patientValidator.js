import Joi from 'joi';
import { dateOnlySchema } from './commonValidator.js';

export const createPatientSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required(),
  birth_date: dateOnlySchema.allow(null),
  gender: Joi.string().max(20).allow('', null),
  phone: Joi.string().max(20).allow('', null),
  address: Joi.string().allow('', null),
  occupation: Joi.string().max(100).allow('', null),
  notes: Joi.string().allow('', null),
});
