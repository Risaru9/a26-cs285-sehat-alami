import predictionClient from '../config/predictionClient.js';
import AppError from '../utils/AppError.js';

class PredictionApiService {
  async predictReturnProbability(payload) {
    const endpoint = process.env.PREDICTION_API_ENDPOINT;

    if (!process.env.PREDICTION_SERVICE_URL || endpoint !== '/predict/return-30d') {
      throw new AppError(
        'Endpoint layanan prediksi belum dikonfigurasi',
        503,
        'PREDICTION_SERVICE_NOT_CONFIGURED'
      );
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      Array.isArray(payload) ||
      Object.keys(payload).length === 0
    ) {
      throw new AppError(
        'Data permintaan prediksi tidak valid',
        400,
        'INVALID_PREDICTION_PAYLOAD'
      );
    }

    try {
      const response = await predictionClient.post(
        endpoint,
        payload
      );

      return response.data;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (error.response) {
        throw new AppError(
          'Layanan prediksi gagal memproses permintaan',
          502,
          'PREDICTION_SERVICE_ERROR'
        );
      }

      if (
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT'
      ) {
        throw new AppError(
          'Layanan prediksi membutuhkan waktu terlalu lama',
          504,
          'PREDICTION_SERVICE_TIMEOUT'
        );
      }

      throw new AppError(
        'Layanan prediksi tidak dapat dihubungi',
        503,
        'PREDICTION_SERVICE_UNAVAILABLE'
      );
    }
  }
}

export default new PredictionApiService();
