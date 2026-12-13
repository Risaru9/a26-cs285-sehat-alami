import express from 'express';
import patientFeatureController from '../controllers/patientFeatureController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import { dateOnlySchema } from '../validators/commonValidator.js';
import Joi from 'joi';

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
