import bookingReminderModel from '../models/bookingReminderModel.js';

class bookingReminderController {
  async getUpcomingReminders(req, res) {
    try {
      const reminders = await bookingReminderModel.getUpcomingReminders();

      return res.status(200).json({
        status: 'success',
        message: 'Daftar pengingat booking berhasil diambil',
        data: reminders,
      });
    } catch (error) {
      console.error('Gagal mengambil pengingat booking:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new bookingReminderController();