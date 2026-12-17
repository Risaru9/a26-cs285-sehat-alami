import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBookingSchema } from '../src/validators/bookingValidator.js';
import { createMedicalRecordSchema } from '../src/validators/medicalRecordValidator.js';

test('booking and service dates must be valid calendar dates without time offsets', () => {
  const booking = {
    patient_id: 1,
    booking_date: '2026-12-30',
    booking_time: '09:00',
  };
  const medicalRecord = {
    patient_id: 1,
    service_date: '2026-12-30',
  };

  assert.equal(createBookingSchema.validate(booking).error, undefined);
  assert.equal(createMedicalRecordSchema.validate(medicalRecord).error, undefined);
  assert.ok(createBookingSchema.validate({
    ...booking,
    booking_date: '2026-02-30',
  }).error);
  assert.ok(createBookingSchema.validate({
    ...booking,
    booking_date: '2026-12-30T09:00:00+07:00',
  }).error);
  assert.ok(createMedicalRecordSchema.validate({
    ...medicalRecord,
    service_date: '2026-02-30',
  }).error);
});

test('BIGINT foreign-key inputs preserve valid decimal strings and reject overflow', () => {
  const booking = {
    patient_id: '9223372036854775807',
    service_id: '9223372036854775807',
    booking_date: '2026-12-30',
    booking_time: '09:00',
  };

  assert.equal(createBookingSchema.validate(booking).error, undefined);
  assert.ok(createBookingSchema.validate({
    ...booking,
    patient_id: '9223372036854775808',
  }).error);
  assert.ok(createBookingSchema.validate({
    ...booking,
    patient_id: Number.MAX_SAFE_INTEGER + 1,
  }).error);
});
