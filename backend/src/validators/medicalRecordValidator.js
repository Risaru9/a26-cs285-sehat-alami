import Joi from 'joi';
import { databaseIdSchema, dateOnlySchema } from './commonValidator.js';

const anamnesisSchema = Joi.object({
  main_complaint: Joi.string().allow('', null),
  complaint_duration: Joi.string().max(150).allow('', null),
  complaint_location: Joi.string().allow('', null),
  pain_level: Joi.number().integer().min(0).max(10).allow(null),
  accompanying_complaints: Joi.string().allow('', null),
  previous_diseases: Joi.string().allow('', null),
  allergy_history: Joi.string().allow('', null),
  current_medications: Joi.string().allow('', null),
  previous_therapy_history: Joi.string().allow('', null),
});

const examinationSchema = Joi.object({
  systolic_pressure: Joi.number().integer().positive().max(2147483647).allow(null),
  diastolic_pressure: Joi.number().integer().positive().max(2147483647).allow(null),
  pulse_rate: Joi.number().integer().positive().max(2147483647).allow(null),
  temperature: Joi.number().min(30).max(45).allow(null),
  physical_examination: Joi.string().allow('', null),
  tongue_examination: Joi.string().allow('', null),
  pulse_examination: Joi.string().allow('', null),
  working_diagnosis: Joi.string().allow('', null),
  tcm_diagnosis: Joi.string().allow('', null),
});

const treatmentSchema = Joi.object({
  service_id: databaseIdSchema.allow(null),
  therapy_type: Joi.string().max(50).required(),
  acupuncture_points: Joi.string().allow('', null),
  needle_count: Joi.number().integer().min(0).max(2147483647).allow(null),
  duration_minutes: Joi.number().integer().min(0).max(2147483647).allow(null),
  electroacupuncture: Joi.boolean(),
  moxibustion: Joi.boolean(),
  additional_actions: Joi.string().allow('', null),
});

const evaluationSchema = Joi.object({
  patient_response: Joi.string().allow('', null),
  complaint_changes: Joi.string().allow('', null),
  side_effects: Joi.string().allow('', null),
  next_therapy_plan: Joi.string().allow('', null),
  patient_education: Joi.string().allow('', null),
});

const consentSchema = Joi.object({
  consent_given: Joi.boolean().required(),
  patient_signed_name: Joi.string().max(100).allow('', null),
  patient_signature_path: Joi.string().max(500).allow('', null),
  practitioner_signed_name: Joi.string().max(100).allow('', null),
  practitioner_signature_path: Joi.string().max(500).allow('', null),
  signed_at: Joi.date().iso().allow(null),
});

export const createMedicalRecordSchema = Joi.object({
  patient_id: databaseIdSchema.required(),
  booking_id: databaseIdSchema.allow(null),
  service_id: databaseIdSchema.allow(null),
  practitioner_id: databaseIdSchema.allow(null),
  service_date: dateOnlySchema.required(),
  notes: Joi.string().allow('', null),
  anamnesis: anamnesisSchema,
  examination: examinationSchema,
  treatments: Joi.array().items(treatmentSchema),
  evaluation: evaluationSchema,
  consent: consentSchema,
});

export const updateMedicalRecordSchema = Joi.object({
  service_date: dateOnlySchema,
  service_id: databaseIdSchema.allow(null),
  practitioner_id: databaseIdSchema.allow(null),
  notes: Joi.string().allow('', null),
  anamnesis: anamnesisSchema,
  examination: examinationSchema,
  treatments: Joi.array().items(treatmentSchema),
  evaluation: evaluationSchema,
  consent: consentSchema,
}).min(1);

export const medicalRecordIdSchema = Joi.object({
  id: databaseIdSchema.required(),
});