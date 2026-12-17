import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPatientSchema } from '../src/validators/patientValidator.js';

test('patient creation requires a non-empty name and a valid date-only birth date', () => {
  assert.equal(createPatientSchema.validate({ name: '   ' }).error !== undefined, true);
  assert.equal(
    createPatientSchema.validate({
      name: 'Contoh Pasien Uji',
      birth_date: '2026-02-30',
    }).error !== undefined,
    true
  );
  assert.ok(createPatientSchema.validate({
    name: 'N'.repeat(101),
  }).error);
  assert.ok(createPatientSchema.validate({
    name: 'Contoh Pasien Uji',
    phone: '1'.repeat(21),
  }).error);

  const valid = createPatientSchema.validate({
    name: ' Contoh Pasien Uji ',
    birth_date: '2000-02-29',
  });

  assert.equal(valid.error, undefined);
  assert.equal(valid.value.name, 'Contoh Pasien Uji');
  assert.equal(valid.value.birth_date, '2000-02-29');
});
