import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import patientFeatureModel from '../src/models/patientFeatureModel.js';
import { calculatePatientFeatures } from '../src/services/patientFeatureService.js';
import pool from '../src/config/database.js';

const originalConnect = pool.connect;

afterEach(() => {
  pool.connect = originalConnect;
});

test('patient features use distinct completed visit dates and a three-date threshold', () => {
  const features = calculatePatientFeatures({
    visitDates: [
      '2026-01-09',
      '2026-01-03',
      '2026-01-01',
      '2026-01-03',
      '2026-01-15',
    ],
    referenceDate: '2026-01-10',
  });

  assert.deepEqual(features, {
    reference_date: '2026-01-10',
    distinct_visit_count: 3,
    days_since_last_visit: 1,
    median_visit_interval_days: 4,
    data_sufficient: true,
  });
});

test('feature rows are saved using only permitted columns in the existing schema', async () => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.includes('SELECT id FROM patients')) {
        return { rows: [{ id: '17' }] };
      }
      if (sql.includes('SELECT DISTINCT service_date')) {
        assert.match(sql, /service_date::text AS service_date/);
        return {
          rows: [
            { service_date: '2026-01-01' },
            { service_date: '2026-01-03' },
            { service_date: '2026-01-09' },
          ],
        };
      }
      if (sql.includes('INSERT INTO patient_features')) {
        return {
          rows: [{
            id: '5',
            patient_id: '17',
            reference_date: '2026-01-10',
            distinct_visit_count: 3,
            days_since_last_visit: 1,
            median_visit_interval_days: '4.00',
            data_sufficient: true,
          }],
        };
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  const result = await patientFeatureModel.calculateAndSave({
    patient_id: '17',
    reference_date: '2026-01-10',
  });

  assert.equal(result.data_sufficient, true);
  const insert = statements.find(({ sql }) => sql.includes('INSERT INTO patient_features'));
  assert.deepEqual(insert.values, ['17', '2026-01-10', 3, 1, 4, true]);
  assert.doesNotMatch(insert.sql, /name|phone|complaint|diagnosis|treatment/i);
  assert.equal(statements.at(-1).sql, 'COMMIT');
});

test('feature calculation returns 404 state for a missing patient without inserting', async () => {
  const statements = [];
  const client = {
    async query(sql) {
      statements.push(sql);
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  const result = await patientFeatureModel.calculateAndSave({
    patient_id: '99',
    reference_date: '2026-01-10',
  });

  assert.equal(result, null);
  assert.equal(statements.at(-1), 'ROLLBACK');
  assert.equal(
    statements.some((sql) => sql.includes('INSERT INTO patient_features')),
    false
  );
});
