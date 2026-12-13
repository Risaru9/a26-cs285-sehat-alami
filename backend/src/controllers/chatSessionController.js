import chatSessionModel from '../models/chatSessionModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

class ChatSessionController {
  async create(req, res) {
    try {
      const session = await chatSessionModel.createSession({
        user_id: req.user.id,
        session_title: req.body.session_title,
      });

      return res.status(201).json({
        status: 'success',
        message: 'Sesi chat berhasil dibuat',
        data: session,
      });
    } catch (error) {
      console.error('Gagal membuat sesi chat:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async list(req, res) {
    try {
      const sessions = await chatSessionModel.getSessionsByUser(req.user.id);

      return res.status(200).json({
        status: 'success',
        message: 'Daftar sesi chat berhasil diambil',
        data: sessions,
      });
    } catch (error) {
      console.error('Gagal mengambil daftar sesi chat:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }

  async getMessages(req, res) {
    if (!isPositiveBigIntId(req.params.sessionId)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID sesi chat tidak valid',
      });
    }

    try {
      const history = await chatSessionModel.getMessagesBySession({
        session_id: req.params.sessionId,
        user_id: req.user.id,
      });

      if (!history) {
        return res.status(404).json({
          status: 'failed',
          message: 'Sesi chat tidak ditemukan',
        });
      }

      return res.status(200).json({
        status: 'success',
        message: 'Riwayat chat berhasil diambil',
        data: history,
      });
    } catch (error) {
      console.error('Gagal mengambil riwayat chat:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new ChatSessionController();
