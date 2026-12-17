import bookingReminderModel from '../models/bookingReminderModel.js';

class BookingReminderController {
  async getUpcomingReminders(req, res) {
    const reminders = await bookingReminderModel.getUpcomingReminders();

    return res.status(200).json({
      status: 'success',
      message: 'Daftar pengingat booking berhasil diambil',
      data: reminders,
    });
  }
}

export default new BookingReminderController();