import Joi from 'joi';
import dashboardModel from '../models/dashboardModel.js';
import { dateOnlySchema } from '../validators/commonValidator.js';

const dashboardQuerySchema = Joi.object({
  date_from: dateOnlySchema.required(),
  date_to: dateOnlySchema.required(),
});

class DashboardController {
  async getSummary(req, res) {
    const { error, value } = dashboardQuerySchema.validate(req.query, {
      abortEarly: false,
      convert: false,
    });

    if (error || value.date_from > value.date_to) {
      return res.status(400).json({
        status: 'failed',
        message: 'Rentang tanggal tidak valid',
        errors: error
          ? error.details.map((detail) => detail.message)
          : ['Tanggal awal tidak boleh melewati tanggal akhir'],
      });
    }

    try {
      const summary = await dashboardModel.getSummary(value);

      return res.status(200).json({
        status: 'success',
        message: 'Ringkasan operasional berhasil diambil',
        data: {
          period: value,
          metrics: Object.fromEntries(
            Object.entries(summary).map(([key, count]) => [key, Number(count)])
          ),
        },
      });
    } catch (error) {
      console.error('Gagal mengambil ringkasan operasional:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new DashboardController();
