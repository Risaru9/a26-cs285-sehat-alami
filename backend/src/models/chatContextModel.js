import pool from '../config/database.js';

class ChatContextModel {
  async getBookingSummary() {
    const result = await pool.query(
      `
        SELECT
          COUNT(*) AS total_today,
          COUNT(*) FILTER (
            WHERE booking_status = 'scheduled'
          ) AS scheduled,
          COUNT(*) FILTER (
            WHERE booking_status = 'completed'
          ) AS completed,
          COUNT(*) FILTER (
            WHERE booking_status = 'cancelled'
          ) AS cancelled,
          COUNT(*) FILTER (
            WHERE attendance_status = 'present'
          ) AS present,
          COUNT(*) FILTER (
            WHERE attendance_status = 'absent'
          ) AS absent,
          COUNT(*) FILTER (
            WHERE attendance_status = 'pending'
          ) AS attendance_pending
        FROM bookings
        WHERE booking_date = (
          NOW() AT TIME ZONE 'Asia/Jakarta'
        )::date
      `
    );

    return result.rows[0];
  }

  async getReminderSummary() {
    const result = await pool.query(
      `
        SELECT
          COUNT(*) FILTER (
            WHERE status = 'pending'
          ) AS pending,
          COUNT(*) FILTER (
            WHERE status = 'sent'
          ) AS sent,
          COUNT(*) FILTER (
            WHERE status = 'failed'
          ) AS failed,
          COUNT(*) FILTER (
            WHERE status = 'pending'
              AND scheduled_at >= NOW()
              AND scheduled_at < NOW() + INTERVAL '24 hours'
          ) AS upcoming_next_24_hours
        FROM booking_reminders
      `
    );

    return result.rows[0];
  }

  async getVisitSummary() {
    const result = await pool.query(
      `
        SELECT
          COUNT(*) AS completed_visits_this_month
        FROM medical_records
        WHERE record_status = 'completed'
          AND service_date >= (
            DATE_TRUNC(
              'month',
              NOW() AT TIME ZONE 'Asia/Jakarta'
            )
          )::date
          AND service_date < (
            DATE_TRUNC(
              'month',
              NOW() AT TIME ZONE 'Asia/Jakarta'
            ) + INTERVAL '1 month'
          )::date
      `
    );

    return result.rows[0];
  }

  async getServiceSummary() {
    const result = await pool.query(
      `
        SELECT
          COUNT(*) AS total_services,
          COUNT(*) FILTER (
            WHERE is_active = TRUE
          ) AS active_services,
          COUNT(*) FILTER (
            WHERE is_active = FALSE
          ) AS inactive_services
        FROM services
      `
    );

    return result.rows[0];
  }
}

export default new ChatContextModel();