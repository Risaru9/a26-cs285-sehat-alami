import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { test } from 'node:test';
import app from '../src/app.js';
import pool from '../src/config/database.js';
import aiGenerationModel from '../src/models/aiGenerationModel.js';

const enabled = process.env.DB_INTEGRATION_TESTS === '1';

test('Supabase integration uses real queries and rolls back synthetic fixtures', {
  skip: !enabled,
}, async () => {
  assert.ok(process.env.DATABASE_URL, 'DATABASE_URL is required');
  assert.ok(process.env.JWT_SECRET, 'JWT_SECRET is required');

  const rawPoolQuery = pool.query.bind(pool);
  const rawPoolConnect = pool.connect.bind(pool);
  const fixtureKey = randomUUID().replaceAll('-', '');
  const username = `db_it_${fixtureKey}`;
  let patientCode;
  let client;
  let server;
  let transactionStarted = false;
  let savepointCount = 0;
  let queryQueue = Promise.resolve();
  const savepoints = [];

  const transactionQuery = (...args) => {
    const pending = queryQueue.then(async () => {
      const queryText = typeof args[0] === 'string' ? args[0] : args[0].text;
      const command = queryText.trim().replace(/\s+/g, ' ').toUpperCase();

      if (command === 'BEGIN') {
        const savepoint = `model_sp_${++savepointCount}`;
        await client.query(`SAVEPOINT ${savepoint}`);
        savepoints.push(savepoint);
        return { rows: [], rowCount: 0 };
      }

      if (command === 'COMMIT') {
        const savepoint = savepoints.pop();
        assert.ok(savepoint, 'Model transaction must have an active savepoint');
        await client.query(`RELEASE SAVEPOINT ${savepoint}`);
        return { rows: [], rowCount: 0 };
      }

      if (command === 'ROLLBACK') {
        const savepoint = savepoints.pop();
        assert.ok(savepoint, 'Model rollback must have an active savepoint');
        await client.query(`ROLLBACK TO SAVEPOINT ${savepoint}`);
        await client.query(`RELEASE SAVEPOINT ${savepoint}`);
        return { rows: [], rowCount: 0 };
      }

      return client.query(...args);
    });

    queryQueue = pending.catch(() => {});
    return pending;
  };

  const testClient = {
    query: (...args) => transactionQuery(...args),
    release: () => {},
  };

  const request = async (path, { token, method = 'GET', body } = {}) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'content-type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    return { status: response.status, body: await response.json() };
  };

  try {
    client = await rawPoolConnect();
    await client.query('BEGIN');
    transactionStarted = true;
    pool.query = (...args) => transactionQuery(...args);
    pool.connect = async () => testClient;

    const adminResult = await client.query(
      `
        INSERT INTO users (name, username, password, role)
        VALUES ('Synthetic DB Integration Admin', $1, $2, 'admin')
        RETURNING id
      `,
      [username, await bcrypt.hash(`db_it_${fixtureKey}`, 4)]
    );
    const ownerResult = await client.query(
      `
        INSERT INTO users (name, username, password, role)
        VALUES ('Synthetic DB Integration Owner', $1, $2, 'owner')
        RETURNING id
      `,
      [`${username}_owner`,await bcrypt.hash(`db_it_owner_${fixtureKey}`,4)]
    );
    const fixtureIds = {
      admin: String(adminResult.rows[0].id),
      owner: String(ownerResult.rows[0].id),
    };
    const dateResult = await client.query(`
      SELECT
        local_now::date::text AS service_date,
        (local_now + INTERVAL '2 hours')::date::text AS booking_date,
        to_char(local_now + INTERVAL '2 hours', 'HH24:MI:SS') AS booking_time,
        (local_now + INTERVAL '4 hours')::date::text AS rescheduled_date,
        to_char(local_now + INTERVAL '4 hours', 'HH24:MI:SS') AS rescheduled_time
      FROM (SELECT CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Jakarta' AS local_now) AS clock
    `);
    const dates = dateResult.rows[0];
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const ownerLogin=await request('/api/auth/login',{method:'POST',body:{username:`${username}_owner`,password:`db_it_owner_${fixtureKey}`}});
    assert.equal(ownerLogin.status,200);
    const ownerToken=ownerLogin.body.data.accessToken;

    const unauthenticated = await request(
      `/api/dashboard/summary?date_from=${dates.service_date}&date_to=${dates.booking_date}`
    );
    assert.equal(unauthenticated.status, 401);

    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { username, password: `db_it_${fixtureKey}` },
    });
    assert.equal(login.status, 200);
    assert.equal(login.body.data.user.role, 'admin');
    assert.equal(Object.hasOwn(login.body.data.user, 'password'), false);
    const adminToken = login.body.data.accessToken;

    const invalidLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { username, password: 'incorrect synthetic password' },
    });
    assert.equal(invalidLogin.status, 401);

    const invalidDashboard = await request(
      '/api/dashboard/summary?date_from=not-a-date&date_to=also-invalid',
      { token: adminToken }
    );
    assert.equal(invalidDashboard.status, 400);

    const patientResponse = await request('/api/patients', {
      token: adminToken,
      method: 'POST',
      body: { name: 'Synthetic Integration Test Patient' },
    });
    assert.equal(patientResponse.status, 201);
    fixtureIds.patient = String(patientResponse.body.data.patient.id);
    patientCode = patientResponse.body.data.patient.patient_code;

    const patientRead = await request(`/api/patients/${fixtureIds.patient}`, {
      token: adminToken,
    });
    assert.equal(patientRead.status, 200);
    const patientList = await request(
      `/api/patients?search=${encodeURIComponent(patientCode)}`,
      { token: adminToken }
    );
    assert.equal(patientList.status, 200);
    assert.ok(patientList.body.data.patients.some(
      (patient) => String(patient.id) === fixtureIds.patient
    ));

    const invalidBooking = await request('/api/bookings', {
      token: adminToken,
      method: 'POST',
      body: {
        patient_id: fixtureIds.patient,
        booking_date: dates.booking_date,
        booking_time: dates.booking_time,
        booking_source: 'invalid-source',
      },
    });
    assert.equal(invalidBooking.status, 400);

    const ownerHistory = await request(
      `/api/patient-history/${fixtureIds.patient}`,
      { token: ownerToken }
    );
    assert.equal(ownerHistory.status, 403);

    const bookingResponse = await request('/api/bookings', {
      token: adminToken,
      method: 'POST',
      body: {
        patient_id: fixtureIds.patient,
        booking_date: dates.booking_date,
        booking_time: dates.booking_time,
        booking_source: 'direct',
      },
    });
    assert.equal(bookingResponse.status, 201);
    assert.equal(bookingResponse.body.data.created_by, fixtureIds.admin);
    assert.ok(bookingResponse.body.data.reminder);
    const bookingId = String(bookingResponse.body.data.id);

    const bookingRead = await request(`/api/bookings/${bookingId}`, {
      token: adminToken,
    });
    assert.equal(bookingRead.status, 200);
    const bookingList = await request('/api/bookings', {
      token: adminToken,
    });
    assert.equal(bookingList.status, 200);
    assert.ok(bookingList.body.data.some(
      (booking) => String(booking.id) === bookingId
    ));

    const attendanceUpdate = await request(
      `/api/bookings/${bookingId}/attendance`,
      {
        token: adminToken,
        method: 'PATCH',
        body: { attendance_status: 'present' },
      }
    );
    assert.equal(attendanceUpdate.status, 200);
    assert.equal(attendanceUpdate.body.data.attendance_status, 'present');

    const reminders = await request('/api/booking-reminders/upcoming', {
      token: adminToken,
    });
    assert.equal(reminders.status, 200);
    assert.ok(reminders.body.data.some((reminder) => (
      String(reminder.booking_id) === bookingId
    )));

    const dashboard = await request(
      `/api/dashboard/summary?date_from=${dates.service_date}&date_to=${dates.booking_date}`,
      { token: adminToken }
    );
    assert.equal(dashboard.status, 200);
    assert.equal(typeof dashboard.body.data.metrics.total_bookings, 'number');

    const ownerDashboard = await request(
      `/api/dashboard/summary?date_from=${dates.service_date}&date_to=${dates.booking_date}`,
      { token: ownerToken }
    );
    assert.equal(ownerDashboard.status, 200);

    const recordResponse = await request('/api/medical-records', {
      token: adminToken,
      method: 'POST',
      body: {
        patient_id: fixtureIds.patient,
        booking_id: bookingId,
        service_date: dates.service_date,
        anamnesis: {},
        examination: {},
        treatments: [{ therapy_type: 'integration_test' }],
        evaluation: {},
        consent: { consent_given: true },
      },
    });
    assert.equal(recordResponse.status, 201);
    assert.equal(recordResponse.body.data.recorded_by, fixtureIds.admin);
    const medicalRecordId = String(recordResponse.body.data.id);

    const ownerRecord = await request(
      `/api/medical-records/${medicalRecordId}`,
      { token: ownerToken }
    );
    assert.equal(ownerRecord.status, 403);

    const draftRecord = await request(
      `/api/medical-records/${medicalRecordId}`,
      { token: adminToken }
    );
    assert.equal(draftRecord.status, 200);
    assert.equal(draftRecord.body.data.record_status, 'draft');

    const draftUpdate = await request(
      `/api/medical-records/${medicalRecordId}`,
      {
        token: adminToken,
        method: 'PUT',
        body: { notes: null },
      }
    );
    assert.equal(draftUpdate.status, 200);
    assert.equal(draftUpdate.body.data.notes, null);

    const duplicateRecord = await request('/api/medical-records', {
      token: adminToken,
      method: 'POST',
      body: {
        patient_id: fixtureIds.patient,
        booking_id: bookingId,
        service_date: dates.service_date,
      },
    });
    assert.equal(duplicateRecord.status, 409);

    const completedRecord = await request(
      `/api/medical-records/${medicalRecordId}/complete`,
      { token: adminToken, method: 'PATCH' }
    );
    assert.equal(completedRecord.status, 200);

    const immutableRecord = await request(
      `/api/medical-records/${medicalRecordId}`,
      {
        token: adminToken,
        method: 'PUT',
        body: { notes: 'should not persist' },
      }
    );
    assert.equal(immutableRecord.status, 400);

    const recordList = await request(
      `/api/medical-records?patient_id=${fixtureIds.patient}`,
      { token: adminToken }
    );
    assert.equal(recordList.status, 200);
    assert.ok(recordList.body.data.some((record) => (
      String(record.id) === medicalRecordId
    )));

    const history = await request(
      `/api/patient-history/${fixtureIds.patient}`,
      { token: adminToken }
    );
    assert.equal(history.status, 200);
    assert.ok(history.body.data.total_visits >= 1);

    const features = await request(`/api/patient-features/${fixtureIds.patient}`, {
      token: adminToken,
      method: 'POST',
      body: { reference_date: dates.service_date },
    });
    assert.equal(features.status, 200);
    assert.equal(features.body.data.distinct_visit_count, 1);

    const ownerFeatures = await request(
      `/api/patient-features/${fixtureIds.patient}`,
      {
        token: ownerToken,
        method: 'POST',
        body: { reference_date: dates.service_date },
      }
    );
    assert.equal(ownerFeatures.status, 403);

    const rescheduled = await request(
      `/api/bookings/${bookingId}/reschedule`,
      {
        token: adminToken,
        method: 'PUT',
        body: {
          booking_date: dates.rescheduled_date,
          booking_time: dates.rescheduled_time,
        },
      }
    );
    assert.equal(rescheduled.status, 200);
    assert.ok(rescheduled.body.data.reminder);
    const rescheduledReminderStates = await client.query(
      `
        SELECT status, COUNT(*) AS count
        FROM booking_reminders
        WHERE booking_id = $1
        GROUP BY status
      `,
      [bookingId]
    );
    assert.ok(rescheduledReminderStates.rows.some(
      (row) => row.status === 'cancelled' && Number(row.count) > 0
    ));
    assert.ok(rescheduledReminderStates.rows.some(
      (row) => row.status === 'pending' && Number(row.count) > 0
    ));

    const cancelled = await request(`/api/bookings/${bookingId}/status`, {
      token: adminToken,
      method: 'PATCH',
      body: { booking_status: 'cancelled' },
    });
    assert.equal(cancelled.status, 200);
    assert.ok(cancelled.body.data.reminders.length > 0);

    const sessionResponse = await request('/api/chat/sessions', {
      token: adminToken,
      method: 'POST',
      body: { session_title: 'Synthetic integration session' },
    });
    assert.equal(sessionResponse.status, 201);
    const sessionId = String(sessionResponse.body.data.id);

    const promptResult = await client.query(
      `
        INSERT INTO chat_messages (session_id, sender_type, message_content)
        VALUES
          ($1, 'user', 'synthetic prompt'),
          ($1, 'assistant', 'synthetic response'),
          ($1, 'system', 'internal synthetic instruction')
        RETURNING id, sender_type
      `,
      [sessionId]
    );
    const promptMessageId = promptResult.rows.find(
      (message) => message.sender_type === 'user'
    ).id;
    const responseMessageId = promptResult.rows.find(
      (message) => message.sender_type === 'assistant'
    ).id;

    const generation = await aiGenerationModel.startGeneration({
      session_id: sessionId,
      user_id: fixtureIds.admin,
      prompt_message_id: promptMessageId,
      provider: 'integration-test',
      model_name: 'synthetic',
      generation_type: 'integration_test',
    });
    const completedGeneration = await aiGenerationModel.completeGeneration({
      id: generation.id,
      response_message_id: responseMessageId,
      prompt_tokens: 1,
      completion_tokens: 1,
    });
    assert.equal(completedGeneration.generation_status, 'success');

    const sessionList = await request('/api/chat/sessions', {
      token: adminToken,
    });
    assert.equal(sessionList.status, 200);
    assert.ok(sessionList.body.data.some((session) => (
      String(session.id) === sessionId
    )));

    const messages = await request(
      `/api/chat/sessions/${sessionId}/messages`,
      { token: adminToken }
    );
    assert.equal(messages.status, 200);
    assert.equal(messages.body.data.messages.length, 2);
    assert.ok(messages.body.data.messages.every(
      (message) => message.sender_type !== 'system'
    ));

    const otherOwnerMessages = await request(
      `/api/chat/sessions/${sessionId}/messages`,
      { token: ownerToken }
    );
    assert.equal(otherOwnerMessages.status, 404);
  } finally {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }

    pool.query = rawPoolQuery;
    pool.connect = rawPoolConnect;

    if (client) {
      if (transactionStarted) {
        await queryQueue;
        await client.query('ROLLBACK');
      }
      client.release();
    }

    try {
      if (transactionStarted) {
        const remainingFixtures = await rawPoolQuery(
          `
            SELECT
              (
                SELECT COUNT(*)
                FROM users
                WHERE username IN ($1::text, $1::text || '_owner')
              ) AS users,
              (
                SELECT COUNT(*)
                FROM patients
                WHERE patient_code = $2
              ) AS patients,
              (
                SELECT COUNT(*)
                FROM bookings b
                JOIN patients p ON p.id = b.patient_id
                WHERE p.patient_code = $2
              ) AS bookings,
              (
                SELECT COUNT(*)
                FROM booking_reminders br
                JOIN bookings b ON b.id = br.booking_id
                JOIN patients p ON p.id = b.patient_id
                WHERE p.patient_code = $2
              ) AS reminders,
              (
                SELECT COUNT(*)
                FROM medical_records mr
                JOIN patients p ON p.id = mr.patient_id
                WHERE p.patient_code = $2
              ) AS medical_records,
              (
                SELECT COUNT(*)
                FROM patient_features pf
                JOIN patients p ON p.id = pf.patient_id
                WHERE p.patient_code = $2
              ) AS patient_features,
              (
                SELECT COUNT(*)
                FROM chat_sessions s
                JOIN users u ON u.id = s.user_id
                WHERE u.username IN ($1::text, $1::text || '_owner')
              ) AS chat_sessions,
              (
                SELECT COUNT(*)
                FROM chat_messages m
                JOIN chat_sessions s ON s.id = m.session_id
                JOIN users u ON u.id = s.user_id
                WHERE u.username IN ($1::text, $1::text || '_owner')
              ) AS chat_messages,
              (
                SELECT COUNT(*)
                FROM ai_generations g
                JOIN users u ON u.id = g.user_id
                WHERE u.username IN ($1::text, $1::text || '_owner')
              ) AS ai_generations
          `,
          [username, patientCode]
        );
        assert.ok(Object.values(remainingFixtures.rows[0]).every(
          (count) => Number(count) === 0
        ));
      }
    } finally {
      await pool.end();
    }
  }
});
