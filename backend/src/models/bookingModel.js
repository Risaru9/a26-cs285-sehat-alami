import pool from '../config/database.js';
import { randomUUID } from 'node:crypto';

class bookingModel {
    async createBooking({
        patient_id,
        service_id,
        created_by,
        booking_date,
        booking_time,
        booking_source,
        complaint,
    }) {
        const bookingCode = `BK-${randomUUID()
            .slice(0, 8)
            .toUpperCase()}`;

        const client = await pool.connect();

        try {
            await client.query('BEGIN');

            const result = await client.query(
                `
                    INSERT INTO bookings (
                        booking_code,
                        patient_id,
                        service_id,
                        created_by,
                        booking_date,
                        booking_time,
                        booking_source,complaint
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7,$8)
                    RETURNING
                        id,
                        booking_code,
                        patient_id,
                        service_id,
                        created_by,
                        booking_date::text AS booking_date,
                        booking_time,
                        booking_status,
                        attendance_status,
                        booking_source,
                        created_at
                `,
                [
                    bookingCode,
                    patient_id,
                    service_id || null,
                    created_by,
                    booking_date,
                    booking_time,
                    booking_source || null,
                    complaint || null,
                ]
            );

            const reminderResult = await client.query(
                `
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
                [result.rows[0].id]
            );

            await client.query('COMMIT');

            return {
                ...result.rows[0],
                reminder: reminderResult.rows[0] || null,
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    }


    async getAllBookings() {
    const query = {
        text: `
        SELECT
            b.id,
            b.booking_code,
            b.patient_id,
            p.patient_code,
            p.name AS patient_name,
            b.service_id,
            s.service_name,
            s.duration_minutes, s.price, b.complaint,
            b.booking_date::text AS booking_date,
            b.booking_time,
            b.booking_status,
            b.attendance_status,
            b.booking_source,
            b.created_at
        FROM bookings b
        JOIN patients p ON p.id = b.patient_id
        LEFT JOIN services s ON s.id = b.service_id
        ORDER BY b.booking_date DESC, b.booking_time DESC
        `,
    };

    const result = await pool.query(query);
    return result.rows;
    }

    async getBookingById(id) {
    const query = {
        text: `
        SELECT
            b.id,
            b.booking_code,
            b.patient_id,
            p.patient_code,
            p.name AS patient_name,
            p.birth_date::text AS birth_date,
            p.gender,
            p.phone,
            p.address,
            b.service_id,
            s.service_name,
            s.duration_minutes, s.price, b.complaint,
            b.created_by,
            u.name AS created_by_name,
            b.booking_date::text AS booking_date,
            b.booking_time,
            b.booking_status,
            b.attendance_status,
            b.booking_source,
            b.created_at,
            b.updated_at
        FROM bookings b
        JOIN patients p ON p.id = b.patient_id
        LEFT JOIN services s ON s.id = b.service_id
        JOIN users u ON u.id = b.created_by
        WHERE b.id = $1
        `,
        values: [id],
    };

    const result = await pool.query(query);
    return result.rows[0];
    }

    async updateBooking({ id, booking_date, booking_time }) {
    const query = {
        text: `
        UPDATE bookings
        SET
            booking_date = $1,
            booking_time = $2,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING
            id,
            booking_code,
            patient_id,
            service_id,
            booking_date::text AS booking_date,
            booking_time,
            booking_status,
            attendance_status,
            booking_source,
            created_at,
            updated_at
        `,
        values: [booking_date, booking_time, id],
    };

    const result = await pool.query(query);
    return result.rows[0];
    }

    async updateBookingStatus({ id, booking_status }) {
    const query = {
        text: `
        UPDATE bookings
        SET
            booking_status = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING
            id,
            booking_code,
            booking_status,
            attendance_status,
            updated_at
        `,
        values: [booking_status, id],
    };

    const result = await pool.query(query);
    return result.rows[0];
    }

    async updateAttendanceStatus({ id, attendance_status }) {
    const query = {
        text: `
        UPDATE bookings
        SET
            attendance_status = $1,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING
            id,
            booking_code,
            booking_status,
            attendance_status,
            updated_at
        `,
        values: [attendance_status, id],
    };

    const result = await pool.query(query);
    return result.rows[0];
    }

    async rescheduleBooking({ id, booking_date, booking_time }) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        // update jadwal booking
        const bookingQuery = {
        text: `
            UPDATE bookings
            SET
            booking_date = $1,
            booking_time = $2,
            updated_at = CURRENT_TIMESTAMP
            WHERE id = $3
            AND booking_status = 'scheduled'
            RETURNING
            id,
            booking_code,
            patient_id,
            service_id,
            booking_date::text AS booking_date,
            booking_time,
            booking_status,
            attendance_status,
            booking_source,
            updated_at
        `,
        values: [booking_date, booking_time, id],
        };

        const bookingResult = await client.query(bookingQuery);
        const booking = bookingResult.rows[0];

        if (!booking) {
        await client.query('ROLLBACK');
        return null;
        }

        // cancel pengingat lama yang masih pending
        await client.query(
        `
            UPDATE booking_reminders
            SET
                status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_id = $1
            AND status = 'pending'
        `,
        [id]
        );

        // buat pengingat baru, 30 menit sebelum jadwal
        const reminderResult = await client.query(
        `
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
        [id]
        );

        await client.query('COMMIT');

        return {
        booking,
        reminder: reminderResult.rows[0] || null,
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
    }

    async updateBookingStatusWithReminders({ id, booking_status }) {
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const bookingResult = await client.query(
        `
            UPDATE bookings
            SET
            booking_status = $1,
            updated_at = CURRENT_TIMESTAMP
            WHERE id = $2
            RETURNING
            id,
            booking_code,
            booking_status,
            attendance_status,
            updated_at
        `,
        [booking_status, id]
        );

        const booking = bookingResult.rows[0];

        if (!booking) {
        await client.query('ROLLBACK');
        return null;
        }

        let reminders = [];

        if (booking_status === 'cancelled' || booking_status === 'completed') {
        const reminderResult = await client.query(
            `
            UPDATE booking_reminders
            SET
                status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_id = $1
                AND status = 'pending'
            RETURNING
                id,
                booking_id,
                scheduled_at,
                status
            `,
            [id]
        );

        reminders = reminderResult.rows;
        }

        if (booking_status === 'scheduled') {
        const reminderResult = await client.query(
            `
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
            ) DO UPDATE SET
                status = 'pending',
                sent_at = NULL,
                error_message = NULL,
                updated_at = CURRENT_TIMESTAMP
            WHERE booking_reminders.status = 'cancelled'
            RETURNING
                id,
                booking_id,
                scheduled_at,
                status
            `,
            [id]
        );

        reminders = reminderResult.rows;
        }

        await client.query('COMMIT');

        return { booking, reminders };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
    }

}

export default new bookingModel();