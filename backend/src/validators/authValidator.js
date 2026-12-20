import Joi from 'joi';

export const loginSchema = Joi.object({
  username: Joi.string().trim().max(50).required(),
  password: Joi.string().max(72,'utf8').required(),
  session_mode:Joi.string().valid('browser','api').default('api'),
});
