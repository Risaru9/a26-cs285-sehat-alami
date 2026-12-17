import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import medicalHistoryController from '../src/controllers/medicalHistoryController.js';
import medicalRecordController from '../src/controllers/medicalRecordController.js';
import patientController from '../src/controllers/patientController.js';
import pool from '../src/config/database.js';

const originalQuery = pool.query;

afterEach(() => {
  pool.query = originalQuery;
});

const captureResponse = () => {
  const response = {};
  return {
    response,
    status(code) {
      response.statusCode = code;
      return this;
    },
    json(body) {
      response.body = body;
      return this;
    },
  };
};

test('invalid medical record filters return 400 before reaching PostgreSQL', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    throw new Error('must not query');
  };

  for (const query of [
    { patient_id: '9223372036854775808' },
    { date_from: '2026-02-30' },
    { date_from: '2026-03-02', date_to: '2026-03-01' },
  ]) {
    const res = captureResponse();
    await medicalRecordController.getMedicalRecords({ query }, res);
    assert.equal(res.response.statusCode, 400);
  }

  assert.equal(queried, false);
});

test('invalid patient search values return 400 before reaching PostgreSQL', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    throw new Error('must not query');
  };

  const res = captureResponse();
  await patientController.getPatients({ query: { search: ['not-a-string'] } }, res);

  assert.equal(res.response.statusCode, 400);
  assert.equal(queried, false);
});

test('patient history rejects IDs outside the PostgreSQL BIGINT range', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    throw new Error('must not query');
  };

  const res = captureResponse();
  await medicalHistoryController.getPatientHistory(
    { params: { patientId: '9223372036854775808' } },
    res
  );

  assert.equal(res.response.statusCode, 400);
  assert.equal(queried, false);
});
