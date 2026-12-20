import chatSessionModel from '../models/chatSessionModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';
import chatMessageModel from '../models/chatMessageModel.js';
import chatService from '../services/chatService.js';
import AppError from '../utils/AppError.js';

class ChatSessionController {
  async create(req, res) {
    const session = await chatSessionModel.createSession({
      user_id: req.user.id,
      session_title: req.body.session_title,
    });

    return res.status(201).json({
      status: 'success',
      message: 'Sesi chat berhasil dibuat',
      data: session,
    });
  }

  async list(req, res) {
    const sessions = await chatSessionModel.getSessionsByUser(req.user.id);

    return res.status(200).json({
      status: 'success',
      message: 'Daftar sesi chat berhasil diambil',
      data: sessions,
    });
  }

  async getMessages(req, res) {
    if (!isPositiveBigIntId(req.params.sessionId)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID sesi chat tidak valid',
      });
    }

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
  }

  async sendMessage(req, res) {
    const { session_id, question } = req.body;

    const session = await chatSessionModel.getSessionByIdAndUser({
      session_id,
      user_id: req.user.id,
    });

    if (!session) {
      return res.status(404).json({
        status: 'failed',
        message: 'Sesi chat tidak ditemukan',
      });
    }

    if (!session.is_active) {
      return res.status(400).json({
        status: 'failed',
        message: 'Sesi chat sudah tidak aktif',
      });
    }

    const userMessage = await chatMessageModel.createMessage({
      session_id,
      sender_type: 'user',
      message_content: question,
      metadata: {
        processing_status: 'processing',
      },
    });

    let result;
    let context;

    // Meminta jawaban dari layanan AI
    try {
      const response = await chatService.generateAnswer({
        question,
      });

      result = response.result;
      context = response.context;

      if (typeof result.answer !== 'string' || !result.answer.trim()) {
        throw new AppError(
          'Layanan AI tidak menghasilkan jawaban yang valid',
          502,
          'AI_INVALID_RESPONSE'
        );
      }
    } catch (error) {
      await chatMessageModel.updateMessageMetadata({
        message_id: userMessage.id,
        metadata: {
          processing_status: 'failed',
          error_code: error.code || 'AI_SERVICE_ERROR',
        },
      });

      throw error;
    }

    // Menyimpan jawaban AI
    try {
      const assistantMessage = await chatMessageModel.createMessage({
        session_id,
        sender_type: 'assistant',
        message_content: result.answer,
        citations: result.sources || null,
        metadata: {
          is_simulated: result.is_simulated,
          intent: result.intent || null,
          ai_status: result.status || null,
          context_generated_at: context.generated_at,
          ...(result.generation_provider ? { generation_provider: result.generation_provider, generation_model: result.generation_model } : {}),
        },
      });

      const updatedUserMessage =
        await chatMessageModel.updateMessageMetadata({
          message_id: userMessage.id,
          metadata: {
            processing_status: 'completed',
          },
        });

      return res.status(200).json({
        status: 'success',
        message: 'Pesan berhasil diproses',
        data: {
          user_message: updatedUserMessage,
          assistant_message: assistantMessage,
        },
      });
    } catch (error) {
      await chatMessageModel.updateMessageMetadata({
        message_id: userMessage.id,
        metadata: {
          processing_status: 'failed',
          error_code: 'MESSAGE_STORAGE_ERROR',
        },
      });

      throw new AppError(
        'Gagal menyimpan hasil percakapan',
        500,
        'MESSAGE_STORAGE_ERROR'
      );
    }
  }
}

export default new ChatSessionController();
