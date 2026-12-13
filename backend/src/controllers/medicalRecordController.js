import Joi from 'joi';
import medicalRecordModel from '../models/medicalRecordModel.js';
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

class medicalRecordController {
  async createMedicalRecord(req, res) {
    try {
      const medicalRecord = await medicalRecordModel.createMedicalRecord({
        ...req.body,
        recorded_by: req.user.id,
      });

      return res.status(201).json({
        status: 'success',
        message: 'Rekam medis berhasil dibuat',
        data: medicalRecord,
      });
    } catch (error) {
      console.error('Gagal membuat rekam medis:', error.message);

      return res.status(error.statusCode || 500).json({
        status: 'failed',
        message: error.statusCode
          ? error.message
          : 'Terjadi kesalahan pada server',
      });
    }
  }

  async getMedicalRecords(req, res) {
    try {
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
    } catch (error) {
      console.error('Gagal mengambil rekam medis:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async getMedicalRecordById(req, res) {
    try {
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
    } catch (error) {
      console.error('Gagal mengambil detail rekam medis:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async updateMedicalRecord(req, res) {
    try {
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
    } catch (error) {
      console.error('Gagal memperbarui rekam medis:', error.message);

      return res.status(error.statusCode || 500).json({
        status: 'failed',
        message: error.statusCode
          ? error.message
          : 'Terjadi kesalahan pada server',
      });
    }
  }

  async completeMedicalRecord(req, res) {
    try {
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

      return res.status(200).json({
        status: 'success',
        message: 'Rekam medis berhasil diselesaikan',
        data: medicalRecord,
      });
    } catch (error) {
      console.error('Gagal menyelesaikan rekam medis:', error.message);

      return res.status(error.statusCode || 500).json({
        status: 'failed',
        message: error.statusCode
          ? error.message
          : 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new medicalRecordController();