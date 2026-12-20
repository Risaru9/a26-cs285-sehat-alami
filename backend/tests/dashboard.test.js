import assert from 'node:assert/strict';
import http from 'node:http';
import { after, test } from 'node:test';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import jwt from 'jsonwebtoken';
import {randomUUID} from 'node:crypto';
import authModel from '../src/models/authModel.js';
import {jwtOptions} from '../src/config/authSecurity.js';
import app from '../src/app.js';
import pool from '../src/config/database.js';

process.env.JWT_SECRET = 'test-only-secret';

const originalQuery = pool.query;
const originalConnect = pool.connect;
const originalSession=authModel.getActiveSession;
const sessions=new Map();
authModel.getActiveSession=async(id,userId)=>sessions.get(id)?.id===userId?sessions.get(id):undefined;
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const port = server.address().port;

after(async () => {
  pool.query = originalQuery;
  pool.connect = originalConnect;
  authModel.getActiveSession=originalSession;
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

const tokenFor = role=>{
  const sid=randomUUID();sessions.set(sid,{id:'1',role});
  return jwt.sign({id:'1',role},process.env.JWT_SECRET,{...jwtOptions,jwtid:sid,expiresIn:'5m'});
};

const request = (method, path, token, body) =>
  new Promise((resolve, reject) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const request = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers,
      },
      (response) => {
        let body = '';
        response.setEncoding('utf8');
        response.on('data', (chunk) => {
          body += chunk;
        });
        response.on('end', () => {
          resolve({
            statusCode: response.statusCode,
            body: JSON.parse(body),
          });
        });
      }
    );

    request.on('error', reject);
    request.end(body === undefined ? undefined : JSON.stringify(body));
  });

const get = (path, token) => request('GET', path, token);
const post = (path, token, body) => request('POST', path, token, body);

test('dashboard returns restricted operational counts to Admin and Owner', async () => {
  let calls = 0;
  pool.query = async (_query, values) => {
    calls += 1;
    assert.deepEqual(values, ['2026-01-01', '2026-01-31']);
    return {
      rows: [{
        total_bookings: '12',
        scheduled_bookings: '5',
        cancelled_bookings: '1',
        completed_bookings: '6',
        present_bookings: '6',
        absent_bookings: '0',
        completed_visits: '4',
        draft_medical_records: '2',
        new_patients: '3',
      }],
    };
  };

  for (const role of ['admin', 'owner']) {
    const response = await get(
      '/api/dashboard/summary?date_from=2026-01-01&date_to=2026-01-31',
      tokenFor(role)
    );

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.body.data.period, {
      date_from: '2026-01-01',
      date_to: '2026-01-31',
    });
    assert.equal(response.body.data.metrics.completed_visits, 4);
    assert.equal(response.body.data.metrics.total_bookings, 12);
    assert.equal(Object.hasOwn(response.body.data.metrics, 'patient_name'), false);
  }

  assert.equal(calls, 2);
});

test('dashboard rejects unauthenticated and unauthorized callers', async () => {
  const path = '/api/dashboard/summary?date_from=2026-01-01&date_to=2026-01-31';

  assert.equal((await get(path)).statusCode, 401);
  assert.equal((await get(path, tokenFor('staff'))).statusCode, 403);
});

test('web-only staging rejects generation requests before querying data or calling AI', async (t) => {
  const previous = process.env.AI_SERVICES_ENABLED;
  const previousQuery = pool.query;
  t.after(() => {
    if (previous === undefined) delete process.env.AI_SERVICES_ENABLED;
    else process.env.AI_SERVICES_ENABLED = previous;
    pool.query = previousQuery;
  });
  process.env.AI_SERVICES_ENABLED = 'false';
  pool.query = () => assert.fail('AI-disabled routes should not query the database');
  const token = tokenFor('owner');
  for (const path of ['/api/dashboard/insights', '/api/chat/sessions/messages', '/api/predictions/run']) {
    const response = await post(path, token, {});
    assert.equal(response.statusCode, 503);
    assert.equal(response.body.error.code, 'AI_SERVICES_DISABLED');
  }
});

test('Owner cannot read detailed patient medical history', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    return { rows: [] };
  };

  const response = await get(
    '/api/patient-history/17',
    tokenFor('owner')
  );

  assert.equal(response.statusCode, 403);
  assert.equal(queried, false);
});

test('dashboard rejects invalid or reversed date ranges before querying', async () => {
  let queried = false;
  pool.query = async () => {
    queried = true;
    return { rows: [] };
  };
  const token = tokenFor('admin');

  const invalidDate = await get(
    '/api/dashboard/summary?date_from=2026-02-30&date_to=2026-03-01',
    token
  );
  const reversedRange = await get(
    '/api/dashboard/summary?date_from=2026-02-02&date_to=2026-02-01',
    token
  );

  assert.equal(invalidDate.statusCode, 400);
  assert.equal(reversedRange.statusCode, 400);
  assert.equal(queried, false);
});

test('dashboard hides database errors from API clients', async () => {
  pool.query = async () => {
    throw new Error('database connection details');
  };

  const response = await get(
    '/api/dashboard/summary?date_from=2026-01-01&date_to=2026-01-31',
    tokenFor('owner')
  );

  assert.equal(response.statusCode, 500);
  assert.equal(response.body.message, 'Terjadi kesalahan pada server');
  assert.doesNotMatch(JSON.stringify(response.body), /database connection details/);
});

test('patient feature endpoint persists for Admin only and validates reference date', async () => {
  let connectCalls = 0;
  const client = {
    async query(sql) {
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') {
        return { rows: [] };
      }
      if (sql.includes('SELECT id FROM patients')) {
        return { rows: [{ id: '17' }] };
      }
      if (sql.includes('SELECT DISTINCT service_date')) {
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
      throw new Error('Unexpected SQL');
    },
    release() {},
  };
  pool.connect = async () => {
    connectCalls += 1;
    return client;
  };

  const path = '/api/patient-features/17';
  const success = await post(path, tokenFor('admin'), {
    reference_date: '2026-01-10',
  });
  assert.equal(success.statusCode, 200);
  assert.equal(success.body.data.data_sufficient, true);
  assert.equal(success.body.data.minimum_visit_dates, 3);

  const ownerRequest = await post(path, tokenFor('owner'), {
    reference_date: '2026-01-10',
  });
  const invalidDate = await post(path, tokenFor('admin'), {
    reference_date: '2026-02-30',
  });

  assert.equal(ownerRequest.statusCode, 403);
  assert.equal(invalidDate.statusCode, 400);
  assert.equal(connectCalls, 1);
});

test('Postman collection is valid JSON and includes the dashboard request', () => {
  const collection = JSON.parse(
    readFileSync(
      new URL('../postman/sehat-alami-backend.postman_collection.json', import.meta.url),
      'utf8'
    )
  );
  const dashboardFolder = collection.item.find((item) => item.name === 'Dashboard');
  const chatFolder = collection.item.find((item) => item.name === 'Chat session history');
  const featuresFolder = collection.item.find(
    (item) => item.name === 'Data Science feature preparation'
  );

  assert.ok(dashboardFolder);
  assert.equal(dashboardFolder.item[0].request.method, 'GET');
  assert.ok(chatFolder);
  assert.ok(featuresFolder);
});
