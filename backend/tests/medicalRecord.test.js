import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import medicalRecordModel from '../src/models/medicalRecordModel.js';
import pool from '../src/config/database.js';

const originalConnect = pool.connect;
const originalQuery = pool.query;

afterEach(() => {
  pool.connect = originalConnect;
  pool.query = originalQuery;
});

test('a booking cannot be used for a second main medical record', async () => {
  const statements = [];
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes('SELECT patient_id, booking_status')) {
        return { rows: [{ patient_id: 11, booking_status: 'scheduled' }] };
      }
      if (sql.includes('SELECT id') && sql.includes('medical_records')) {
        return { rows: [{ id: 24 }] };
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  await assert.rejects(
    medicalRecordModel.createMedicalRecord({
      patient_id: 11,
      booking_id: 18,
      recorded_by: 3,
      service_date: '2026-12-30',
    }),
    (error) => error.statusCode === 409
  );

  assert.equal(statements.at(-1), 'ROLLBACK');
  assert.equal(
    statements.some((sql) => sql.includes('INSERT INTO medical_records')),
    false
  );
});

test('database uniqueness errors map to a booking conflict response', async () => {
  const statements = [];
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes('SELECT patient_id, booking_status')) {
        return { rows: [{ patient_id: 11, booking_status: 'scheduled' }] };
      }
      if (sql.includes('SELECT id') && sql.includes('medical_records')) {
        return { rows: [] };
      }
      if (sql.includes('INSERT INTO medical_records')) {
        const error = new Error('unique constraint details');
        error.code = '23505';
        error.constraint = 'medical_records_booking_id_key';
        throw error;
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  await assert.rejects(
    medicalRecordModel.createMedicalRecord({
      patient_id: 11,
      booking_id: 18,
      recorded_by: 3,
      service_date: '2026-12-30',
    }),
    (error) =>
      error.statusCode === 409 &&
      error.message === 'Booking sudah memiliki rekam medis'
  );
  assert.equal(statements.at(-1), 'ROLLBACK');
});

test('partial draft updates can clear nullable scalar fields', async () => {
  let update;
  const client = {
    async query(sql, values) {
      if (sql.includes('SELECT record_status')) {
        return { rows: [{ record_status: 'draft' }] };
      }
      if (sql.includes('UPDATE medical_records')) {
        update = { sql, values };
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;
  pool.query = async (sql) => {
    if (sql.includes('FROM medical_records mr')) {
      return { rows: [{ id: 24, record_status: 'draft' }] };
    }
    return { rows: [] };
  };

  await medicalRecordModel.updateMedicalRecord({ id: 24, notes: null });

  assert.match(update.sql, /notes = \$1/);
  assert.deepEqual(update.values, [null, 24]);
});

test('completed medical records remain immutable', async () => {
  const statements = [];
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes('SELECT record_status')) {
        return { rows: [{ record_status: 'completed' }] };
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  await assert.rejects(
    medicalRecordModel.updateMedicalRecord({ id: 24, notes: 'updated' }),
    (error) => error.statusCode === 400
  );

  assert.equal(statements.at(-1), 'ROLLBACK');
  assert.equal(
    statements.some((sql) => sql.includes('UPDATE medical_records')),
    false
  );
});
