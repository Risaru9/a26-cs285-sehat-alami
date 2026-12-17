import Joi from 'joi';
import patientModel from '../models/patientModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

const patientSearchSchema = Joi.object({
  search: Joi.string().trim().allow(''),
});

class PatientController {
  async createPatient(req, res) {
    const patient = await patientModel.createPatient(req.body);

    return res.status(201).json({
      status: 'success',
      message: 'Data pasien berhasil ditambahkan',
      data: {
        patient,
      },
    });
  }

  async getPatients(req, res) {
    const { error, value } = patientSearchSchema.validate(req.query, {
      abortEarly: false,
    });

    if (error) {
      return res.status(400).json({
        status: 'failed',
        message: 'Parameter pencarian tidak valid',
        errors: error.details.map((detail) => detail.message),
      });
    }

    const patients = await patientModel.getPatients(value.search);

    return res.status(200).json({
      status: 'success',
      message: 'Data pasien berhasil ditemukan',
      data: {
        patients,
      },
    });
  }

  async getPatientById(req, res) {
    const { id } = req.params;

    if (!isPositiveBigIntId(id)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID pasien tidak valid',
      });
    }

    const patient = await patientModel.getPatientById(id);

    if (!patient) {
      return res.status(404).json({
        status: 'failed',
        message: 'Data pasien tidak ditemukan',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Detail pasien berhasil ditemukan',
      data: {
        patient,
      },
    });
  }
}

export default new PatientController();