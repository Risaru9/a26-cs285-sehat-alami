import chatContextModel from '../models/chatContextModel.js';

class ChatContextService {
  async getOperationalContext() {
    const [
      bookingSummary,
      reminderSummary,
      visitSummary,
      serviceSummary,
    ] = await Promise.all([
      chatContextModel.getBookingSummary(),
      chatContextModel.getReminderSummary(),
      chatContextModel.getVisitSummary(),
      chatContextModel.getServiceSummary(),
    ]);

    return {
      generated_at: new Date().toISOString(),
      timezone: 'Asia/Jakarta',

      bookings: {
        total_today: Number(bookingSummary.total_today),
        scheduled: Number(bookingSummary.scheduled),
        completed: Number(bookingSummary.completed),
        cancelled: Number(bookingSummary.cancelled),
        present: Number(bookingSummary.present),
        absent: Number(bookingSummary.absent),
        attendance_pending: Number(
          bookingSummary.attendance_pending
        ),
      },

      reminders: {
        pending: Number(reminderSummary.pending),
        sent: Number(reminderSummary.sent),
        failed: Number(reminderSummary.failed),
        upcoming_next_24_hours: Number(
          reminderSummary.upcoming_next_24_hours
        ),
      },

      visits: {
        completed_this_month: Number(
          visitSummary.completed_visits_this_month
        ),
      },

      services: {
        total: Number(serviceSummary.total_services),
        active: Number(serviceSummary.active_services),
        inactive: Number(serviceSummary.inactive_services),
      },
    };
  }
}

export default new ChatContextService();