import Joi from 'joi';
import medicalRecordModel from '../models/medicalRecordModel.js';
import predictionService from '../services/predictionService.js';
import {
  dateOnlySchema,
  isPositiveBigIntId,
  positiveBigIntIdSchema,
} from '../validators/commonValidator.js';

const medicalRecordQuerySchema = Joi.object({
  patient_id: positiveBigIntIdSchema,
  date_from: dateOnlySchema,
  date_to: dateOnlySchema,
}).custom((value, helpers) => {
  if (value.date_from && value.date_to && value.date_from > value.date_to) {
    return helpers.error('any.invalid');
  }

  return value;
}).messages({
  'any.invalid': 'Tanggal awal tidak boleh melewati tanggal akhir',
});

class MedicalRecordController {
  async createMedicalRecord(req, res) {
    const medicalRecord = await medicalRecordModel.createMedicalRecord({
      ...req.body,
      recorded_by: req.user.id,
    });

    return res.status(201).json({
      status: 'success',
      message: 'Rekam medis berhasil dibuat',
      data: medicalRecord,
    });
  }

  async getMedicalRecords(req, res) {
    const { error, value } = medicalRecordQuerySchema.validate(req.query, {
      abortEarly: false,
      convert: false,
    });

    if (error) {
      return res.status(400).json({
        status: 'failed',
        message: 'Filter rekam medis tidak valid',
        errors: error.details.map((detail) => detail.message),
      });
    }

    const medicalRecords = await medicalRecordModel.getMedicalRecords(value);

    return res.status(200).json({
      status: 'success',
      message: 'Daftar rekam medis berhasil diambil',
      data: medicalRecords,
    });
  }

  async getMedicalRecordById(req, res) {
    const { id } = req.params;

    if (!isPositiveBigIntId(id)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID rekam medis tidak valid',
      });
    }

    const medicalRecord = await medicalRecordModel.getMedicalRecordById(id);

    if (!medicalRecord) {
      return res.status(404).json({
        status: 'failed',
        message: 'Rekam medis tidak ditemukan',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Detail rekam medis berhasil diambil',
      data: medicalRecord,
    });
  }

  async updateMedicalRecord(req, res) {
    const { id } = req.params;

    if (!isPositiveBigIntId(id)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID rekam medis tidak valid',
      });
    }

    const medicalRecord = await medicalRecordModel.updateMedicalRecord({
      id,
      ...req.body,
    });

    if (!medicalRecord) {
      return res.status(404).json({
        status: 'failed',
        message: 'Rekam medis tidak ditemukan',
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Rekam medis berhasil diperbarui',
      data: medicalRecord,
    });
  }

  async completeMedicalRecord(req, res) {
    const { id } = req.params;

    if (!isPositiveBigIntId(id)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID rekam medis tidak valid',
      });
    }

    const medicalRecord =
      await medicalRecordModel.completeMedicalRecord(id);

    if (!medicalRecord) {
      return res.status(404).json({
        status: 'failed',
        message: 'Rekam medis tidak ditemukan',
      });
    }

    try {
      await predictionService.processPatientPrediction({
        patient_id: medicalRecord.patient_id,
        reference_date: medicalRecord.service_date,
      });
    } catch (error) {
      console.error('Prediction processing failed:', {
        patient_id: medicalRecord.patient_id,
        reference_date: medicalRecord.service_date,
        error_name: error.name,
        error_code: error.code || null,
        message: error.message,
      });
    }

    return res.status(200).json({
      status: 'success',
      message: 'Rekam medis berhasil diselesaikan',
      data: medicalRecord,
    });
  }
}

export default new MedicalRecordController();