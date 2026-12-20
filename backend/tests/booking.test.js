import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import bookingModel from '../src/models/bookingModel.js';
import pool from '../src/config/database.js';

const originalConnect = pool.connect;

afterEach(() => {
  pool.connect = originalConnect;
});

test('booking and eligible reminder are committed in one transaction', async () => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.includes('INSERT INTO bookings')) {
        return {
          rows: [{
            id: 27,
            booking_code: 'BK-TEST',
            patient_id: 11,
            booking_status: 'scheduled',
          }],
        };
      }
      if (sql.includes('INSERT INTO booking_reminders')) {
        return {
          rows: [{
            id: 39,
            booking_id: 27,
            reminder_type: 'before_30_minutes',
            status: 'pending',
          }],
        };
      }
      return { rows: [] };
    },
    release() {},
  };
  pool.connect = async () => client;

  const result = await bookingModel.createBooking({
    patient_id: 11,
    created_by: 3,
    booking_date: '2026-12-30',
    booking_time: '10:00',
  });

  assert.equal(result.id, 27);
  assert.equal(result.reminder.id, 39);
  assert.equal(statements[0].sql, 'BEGIN');
  assert.match(statements[2].sql, /INSERT INTO booking_reminders/);
  assert.equal(statements[3].sql, 'COMMIT');
});

test('booking creation rolls back if reminder persistence fails', async () => {
  const statements = [];
  let released = false;
  const client = {
    async query(sql) {
      statements.push(sql);
      if (sql.includes('INSERT INTO booking_reminders')) {
        throw new Error('reminder insert failed');
      }
      if (sql.includes('INSERT INTO bookings')) {
        return { rows: [{ id: 27 }] };
      }
      return { rows: [] };
    },
    release() {
      released = true;
    },
  };
  pool.connect = async () => client;

  await assert.rejects(
    bookingModel.createBooking({
      patient_id: 11,
      created_by: 3,
      booking_date: '2026-12-30',
      booking_time: '10:00',
    }),
    /reminder insert failed/
  );

  assert.equal(statements.at(-1), 'ROLLBACK');
  assert.equal(released, true);
});
