import express from 'express';
import patientController from '../controllers/patientController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';
import { createPatientSchema } from '../validators/patientValidator.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin'));

router.get('/', patientController.getPatients.bind(patientController));

router.get('/:id', patientController.getPatientById.bind(patientController));

router.post(
  '/',
  validateData(createPatientSchema),
  patientController.createPatient.bind(patientController)
);

export default router;