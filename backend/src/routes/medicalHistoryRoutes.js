import express from 'express';
import medicalHistoryController from '../controllers/medicalHistoryController.js';
import authentication from '../middlewares/authentication.js';
import authorization from '../middlewares/authorization.js';

const router = express.Router();

router.use(authentication);
router.use(authorization('admin'));

router.get(
    '/:patientId',
    medicalHistoryController.getPatientHistory.bind(medicalHistoryController)
);

export default router;