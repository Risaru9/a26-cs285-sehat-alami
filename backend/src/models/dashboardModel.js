import pool from '../config/database.js';

class DashboardModel {
  async getSummary({ date_from, date_to }) {
    const result = await pool.query(
      `
        SELECT
          booking_stats.total_bookings,
          booking_stats.scheduled_bookings,
          booking_stats.cancelled_bookings,
          booking_stats.completed_bookings,
          booking_stats.present_bookings,
          booking_stats.absent_bookings,
          record_stats.completed_visits,
          record_stats.draft_medical_records,
          patient_stats.new_patients
        FROM (
          SELECT
            COUNT(*) AS total_bookings,
            COUNT(*) FILTER (
              WHERE booking_status = 'scheduled'
            ) AS scheduled_bookings,
            COUNT(*) FILTER (
              WHERE booking_status = 'cancelled'
            ) AS cancelled_bookings,
            COUNT(*) FILTER (
              WHERE booking_status = 'completed'
            ) AS completed_bookings,
            COUNT(*) FILTER (
              WHERE attendance_status = 'present'
            ) AS present_bookings,
            COUNT(*) FILTER (
              WHERE attendance_status = 'absent'
            ) AS absent_bookings
          FROM bookings
          WHERE booking_date BETWEEN $1::date AND $2::date
        ) AS booking_stats
        CROSS JOIN (
          SELECT
            COUNT(*) FILTER (
              WHERE record_status = 'completed'
            ) AS completed_visits,
            COUNT(*) FILTER (
              WHERE record_status = 'draft'
            ) AS draft_medical_records
          FROM medical_records
          WHERE service_date BETWEEN $1::date AND $2::date
        ) AS record_stats
        CROSS JOIN (
          SELECT COUNT(*) AS new_patients
          FROM patients
          WHERE created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Jakarta')
            AND created_at < (
              ($2::date + INTERVAL '1 day')::timestamp
              AT TIME ZONE 'Asia/Jakarta'
            )
        ) AS patient_stats
      `,
      [date_from, date_to]
    );

    return result.rows[0];
  }
}

export default new DashboardModel();
