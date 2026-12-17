import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import medicalHistoryModel from '../src/models/medicalHistoryModel.js';
import pool from '../src/config/database.js';

const originalQuery = pool.query;

afterEach(() => {
  pool.query = originalQuery;
});

test('patient history returns only completed records ordered by service date', async () => {
  const queries = [];
  pool.query = async (query) => {
    queries.push(query.text);
    if (query.text.includes('FROM patients')) {
      return {
        rows: [{ id: '17', patient_code: 'RM-TEST', name: 'Pasien Uji' }],
      };
    }

    return {
      rows: [
        { id: '8', service_date: '2026-03-10' },
        { id: '4', service_date: '2026-02-01' },
      ],
    };
  };

  const history = await medicalHistoryModel.getPatientHistory('17');

  assert.equal(queries.length, 2);
  assert.match(queries[1], /mr\.record_status = 'completed'/);
  assert.match(queries[1], /mr\.service_date::text AS service_date/);
  assert.match(queries[1], /mr\.service_date DESC/);
  assert.equal(history.total_visits, 2);
  assert.equal(history.first_visit_date, '2026-02-01');
  assert.equal(history.last_visit_date, '2026-03-10');
});

test('patient with no completed records has null visit dates', async () => {
  pool.query = async (query) => {
    if (query.text.includes('FROM patients')) {
      return { rows: [{ id: '17', patient_code: 'RM-TEST' }] };
    }
    return { rows: [] };
  };

  const history = await medicalHistoryModel.getPatientHistory('17');

  assert.equal(history.total_visits, 0);
  assert.equal(history.first_visit_date, null);
  assert.equal(history.last_visit_date, null);
  assert.deepEqual(history.visits, []);
});
