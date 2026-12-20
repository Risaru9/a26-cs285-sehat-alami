import aiClient from '../config/aiClient.js';
import AppError from '../utils/AppError.js';

class AIService {
  async generateAnswer({ question, context }) {
    try {
      const response = await aiClient.post('/chat/answer', {
        question,
        context,
      });

      return response.data;
    } catch (error) {
      if (error.response) {
        throw new AppError(
          'Layanan AI gagal memproses pertanyaan',
          502,
          'AI_SERVICE_ERROR'
        );
      }

      if (error.code === 'ECONNABORTED') {
        throw new AppError(
          'Layanan AI membutuhkan waktu terlalu lama',
          504,
          'AI_SERVICE_TIMEOUT'
        );
      }

      throw new AppError(
        'Layanan AI tidak dapat dihubungi',
        503,
        'AI_SERVICE_UNAVAILABLE'
      );
    }
  }
}

export default new AIService();