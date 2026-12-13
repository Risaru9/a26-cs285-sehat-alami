import express from 'express';
import medicalRecordController from '../controllers/medicalRecordController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';
import validateData from '../middlewares/validateData.js';

import {
  createMedicalRecordSchema,
  updateMedicalRecordSchema,
} from '../validators/medicalRecordValidator.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin'));

router.post(
  '/',
  validateData(createMedicalRecordSchema),
  medicalRecordController.createMedicalRecord.bind(medicalRecordController)
);

router.get(
  '/',
  medicalRecordController.getMedicalRecords.bind(medicalRecordController)
);

router.get(
  '/:id',
  medicalRecordController.getMedicalRecordById.bind(medicalRecordController)
);

router.put(
  '/:id',
  validateData(updateMedicalRecordSchema),
  medicalRecordController.updateMedicalRecord.bind(medicalRecordController)
);

router.patch(
  '/:id/complete',
  medicalRecordController.completeMedicalRecord.bind(medicalRecordController)
);

export default router;