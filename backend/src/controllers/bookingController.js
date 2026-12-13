import bookingModel from '../models/bookingModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

class bookingController {
    async createBooking(req, res) {
        try {
        const {
            patient_id,
            service_id,
            booking_date,
            booking_time,
            booking_source,
        } = req.body;

        const booking = await bookingModel.createBooking({
            patient_id,
            service_id,
            created_by: req.user.id,
            booking_date,
            booking_time,
            booking_source,
        });

        return res.status(201).json({
            status: 'success',
            message: 'Booking berhasil dibuat',
            data: {
                ...booking,
            },
        });
        } catch (error) {
        console.error('Gagal membuat booking:', error.message);

        return res.status(500).json({
            status: 'failed',
            message: 'Terjadi kesalahan pada server',
        });
        }
    }

    async getAllBookings(req, res) {
    try {
        const bookings = await bookingModel.getAllBookings();

        return res.status(200).json({
        status: 'success',
        message: 'Daftar booking berhasil diambil',
        data: bookings,
        });
    } catch (error) {
        console.error('Gagal mengambil daftar booking:', error.message);

        return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
        });
    }
    }

    async getBookingById(req, res) {
    try {
        const { id } = req.params;

        if (!isPositiveBigIntId(id)) {
        return res.status(400).json({
            status: 'failed',
            message: 'ID booking tidak valid',
        });
        }

        const booking = await bookingModel.getBookingById(id);

        if (!booking) {
        return res.status(404).json({
            status: 'failed',
            message: 'Booking tidak ditemukan',
        });
        }

        return res.status(200).json({
        status: 'success',
        message: 'Detail booking berhasil diambil',
        data: booking,
        });
    } catch (error) {
        console.error('Gagal mengambil detail booking:', error.message);

        return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
        });
    }
    }

    async updateBooking(req, res) {
    try {
        const { id } = req.params;
        const { booking_date, booking_time } = req.body;

        if (!isPositiveBigIntId(id)) {
        return res.status(400).json({
            status: 'failed',
            message: 'ID booking tidak valid',
        });
        }

        const result = await bookingModel.rescheduleBooking({
        id,
        booking_date,
        booking_time,
        });

        if (!result) {
        return res.status(404).json({
            status: 'failed',
            message: 'Booking tidak ditemukan atau tidak dapat dijadwalkan ulang',
        });
        }

        return res.status(200).json({
        status: 'success',
        message: 'Jadwal booking berhasil diperbarui',
        data: result,
        });
    } catch (error) {
        console.error('Gagal menjadwalkan ulang booking:', error.message);

        return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
        });
    }
    }

    async updateBookingStatus(req, res) {
    try {
        const { id } = req.params;
        const { booking_status } = req.body;

        if (!isPositiveBigIntId(id)) {
        return res.status(400).json({
            status: 'failed',
            message: 'ID booking tidak valid',
        });
        }

        const result = await bookingModel.updateBookingStatusWithReminders({
        id,
        booking_status,
        });

        if (!result) {
        return res.status(404).json({
            status: 'failed',
            message: 'Booking tidak ditemukan',
        });
        }

        return res.status(200).json({
        status: 'success',
        message: 'Status booking berhasil diperbarui',
        data: result,
        });
    } catch (error) {
        console.error('Gagal memperbarui status booking:', error.message);

        return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
        });
    }
    }

    async updateAttendanceStatus(req, res) {
    try {
        const { id } = req.params;

        if (!isPositiveBigIntId(id)) {
        return res.status(400).json({
            status: 'failed',
            message: 'ID booking tidak valid',
        });
        }

        const existingBooking = await bookingModel.getBookingById(id);

        if (!existingBooking) {
        return res.status(404).json({
            status: 'failed',
            message: 'Booking tidak ditemukan',
        });
        }

        const booking = await bookingModel.updateAttendanceStatus({
        id,
        attendance_status: req.body.attendance_status,
        });

        return res.status(200).json({
        status: 'success',
        message: 'Status kehadiran berhasil diperbarui',
        data: booking,
        });
    } catch (error) {
        console.error('Gagal memperbarui status kehadiran:', error.message);

        return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
        });
    }
}

}

export default new bookingController();