import bookingModel from '../models/bookingModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

class BookingController {
  async createBooking(req, res) {
    const {
      patient_id,
      service_id,
      booking_date,
      booking_time,
      booking_source,
      complaint,
    } = req.body;

    const booking = await bookingModel.createBooking({
      patient_id,
      service_id,
      created_by: req.user.id,
      booking_date,
      booking_time,
      booking_source,
      complaint,
    });

    return res.status(201).json({
      status: 'success',
      message: 'Booking berhasil dibuat',
      data: {
        ...booking,
      },
    });
  }

  async getAllBookings(req, res) {
    const bookings = await bookingModel.getAllBookings();

    return res.status(200).json({
      status: 'success',
      message: 'Daftar booking berhasil diambil',
      data: bookings,
    });
  }

  async getBookingById(req, res) {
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
  }

  async updateBooking(req, res) {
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
  }

  async updateBookingStatus(req, res) {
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
  }

  async updateAttendanceStatus(req, res) {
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
  }
}

export default new BookingController();