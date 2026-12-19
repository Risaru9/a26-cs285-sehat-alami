import Joi from 'joi';
import { databaseIdSchema, dateOnlySchema } from './commonValidator.js';

export const createBookingSchema = Joi.object({
  patient_id: databaseIdSchema.required()
    .messages({ 'any.required': 'ID pasien wajib diisi' }),

  service_id: databaseIdSchema.allow(null).optional(),

  booking_date: dateOnlySchema.required()
    .messages({
      'any.required': 'Tanggal booking wajib diisi',
    }),

  booking_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .required()
    .messages({
      'string.pattern.base': 'Jam booking harus menggunakan format HH:mm atau HH:mm:ss',
      'any.required': 'Jam booking wajib diisi',
    }),

  complaint: Joi.string().max(2000).allow('',null),

  booking_source: Joi.string()
    .valid('whatsapp', 'direct')
    .allow(null, '')
    .optional()
    .messages({
      'any.only': 'Sumber booking harus whatsapp atau direct',
    }),
});

export const updateBookingSchema = Joi.object({
  booking_date: dateOnlySchema.required()
    .messages({
      'any.required': 'Tanggal booking wajib diisi',
    }),

  booking_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/)
    .required()
    .messages({
      'string.pattern.base': 'Jam booking harus menggunakan format HH:mm atau HH:mm:ss',
      'any.required': 'Jam booking wajib diisi',
    }),
});

export const updateBookingStatusSchema = Joi.object({
  booking_status: Joi.string()
    .valid('scheduled', 'cancelled', 'completed')
    .required()
    .messages({
      'any.only': 'Status booking tidak valid',
      'any.required': 'Status booking wajib diisi',
    }),
});

export const updateAttendanceStatusSchema = Joi.object({
  attendance_status: Joi.string()
    .valid('pending', 'present', 'absent')
    .required()
    .messages({
      'any.only': 'Status kehadiran tidak valid',
      'any.required': 'Status kehadiran wajib diisi',
    }),
});
