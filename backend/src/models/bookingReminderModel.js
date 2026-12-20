import pool from '../config/database.js';

class bookingReminderModel {
  async createReminder(bookingId) {
    const query = {
      text: `
        INSERT INTO booking_reminders (
          booking_id,
          reminder_type,
          scheduled_at,
          status
        )
        SELECT
          id,
          'before_30_minutes',
          (
            (booking_date + booking_time)
            AT TIME ZONE 'Asia/Jakarta'
          ) - INTERVAL '30 minutes',
          'pending'
        FROM bookings
        WHERE id = $1
          AND booking_status = 'scheduled'
          AND (
            (
              (booking_date + booking_time)
              AT TIME ZONE 'Asia/Jakarta'
            ) - INTERVAL '30 minutes'
          ) > CURRENT_TIMESTAMP
        ON CONFLICT (
          booking_id,
          reminder_type,
          scheduled_at
        ) DO NOTHING
        RETURNING
          id,
          booking_id,
          reminder_type,
          scheduled_at,
          status
      `,
      values: [bookingId],
    };

    const result = await pool.query(query);
    return result.rows[0] || null;
  }

  async cancelPendingReminders(bookingId) {
    const query = {
      text: `
        UPDATE booking_reminders
        SET
          status = 'cancelled',
          updated_at = CURRENT_TIMESTAMP
        WHERE booking_id = $1
          AND status = 'pending'
        RETURNING id, booking_id, scheduled_at, status
      `,
      values: [bookingId],
    };

    const result = await pool.query(query);
    return result.rows;
  }

  async getUpcomingReminders() {
    const query = {
      text: `
        SELECT
          br.id,
          br.booking_id,
          br.reminder_type,
          br.scheduled_at,
          b.booking_code,
          b.booking_date::text AS booking_date,
          b.booking_time,
          p.patient_code,
          p.name AS patient_name,
          p.phone, b.service_id, s.service_name, s.duration_minutes, s.price, b.complaint,b.booking_status,b.attendance_status
        FROM booking_reminders br
        JOIN bookings b ON b.id = br.booking_id
        JOIN patients p ON p.id = b.patient_id
        LEFT JOIN services s ON s.id=b.service_id
        WHERE br.status = 'pending'
          AND br.scheduled_at >= CURRENT_TIMESTAMP
          AND br.scheduled_at <= CURRENT_TIMESTAMP + INTERVAL '24 hours'
        ORDER BY br.scheduled_at ASC
      `,
    };

    const result = await pool.query(query);
    return result.rows;
  }
}

export default new bookingReminderModel();