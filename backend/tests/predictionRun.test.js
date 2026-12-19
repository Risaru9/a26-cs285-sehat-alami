import assert from 'node:assert/strict';
import { test } from 'node:test';
import pool from '../src/config/database.js';
import predictionClient from '../src/config/predictionClient.js';
import predictionApiService from '../src/services/predictionApiService.js';
import { runPredictionSnapshot } from '../src/services/predictionService.js';

test('total DS failure leaves the previously published prediction snapshot in place', async (t) => {
  const client = {
    query: t.mock.fn(async (sql) => {
      if (sql.includes('pg_try_advisory_lock')) return { rows: [{ acquired: true }] };
      if (sql.includes('pg_advisory_unlock')) return { rows: [] };
      if (sql.includes('FROM patients')) return { rows: [{ id: '1', dates: ['2020-01-01', '2020-01-02', '2020-01-03'] }] };
      assert.fail('A failed batch must not start a transaction or write a snapshot.');
    }),
    release: t.mock.fn(),
  };
  t.mock.method(pool, 'connect', async () => client);
  t.mock.method(predictionClient, 'get', async () => ({ data: { model_loaded: true, model_version: 'test-v1' } }));
  t.mock.method(predictionApiService, 'predictReturnProbability', async () => { throw new Error('DS unavailable'); });

  await assert.rejects(runPredictionSnapshot('2020-01-03'), error => error.code === 'PREDICTION_UNAVAILABLE');
  assert.equal(client.release.mock.callCount(), 1);
});
