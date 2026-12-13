import Joi from 'joi';
import patientModel from '../models/patientModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

const patientSearchSchema = Joi.object({
  search: Joi.string().trim().allow(''),
});

class patientController {
  async createPatient(req, res) {
    try {
      const patient = await patientModel.createPatient(req.body);

      return res.status(201).json({
        status: 'success',
        message: 'Data pasien berhasil ditambahkan',
        data: {
          patient,
        },
      });
    } catch (error) {
      console.error('Create patient error:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async getPatients(req, res) {
    try {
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
    } catch (error) {
      console.error('Get patients error:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async getPatientById(req, res) {
    try {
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
    } catch (error) {
      console.error('Get patient detail error:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

}

export default new patientController();