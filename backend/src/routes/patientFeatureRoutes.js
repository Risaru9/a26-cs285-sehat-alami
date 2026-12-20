import express from 'express';
import Joi from 'joi';

import patientFeatureController from '../controllers/patientFeatureController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import { dateOnlySchema } from '../validators/commonValidator.js';

const router = express.Router();
const calculateFeaturesSchema = Joi.object({
  reference_date: dateOnlySchema.required(),
});

router.use(authentication);
router.use(authorization('admin'));

router.post(
  '/:patientId',
  validateData(calculateFeaturesSchema),
  patientFeatureController.calculate.bind(patientFeatureController)
);

export default router;
