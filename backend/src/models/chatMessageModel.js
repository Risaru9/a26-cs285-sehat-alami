import pool from '../config/database.js';

class ChatMessageModel {
  async createMessage({
    session_id,
    sender_type,
    message_content,
    citations,
    metadata,
  }) {
    const result = await pool.query(
      `
        INSERT INTO chat_messages (
          session_id,
          sender_type,
          message_content,
          citations,
          metadata
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING
          id,
          session_id,
          sender_type,
          message_content,
          citations,
          metadata,
          created_at
      `,
      [
        session_id,
        sender_type,
        message_content,
        citations == null ? null : JSON.stringify(citations),
        metadata ?? null,
      ]
    );

    return result.rows[0];
  }

  async getMessagesBySession(session_id) {
    const result = await pool.query(
      `
        SELECT
          id,
          session_id,
          sender_type,
          message_content,
          citations,
          metadata,
          created_at
        FROM chat_messages
        WHERE session_id = $1
          AND sender_type <> 'system'
        ORDER BY created_at ASC, id ASC
      `,
      [session_id]
    );

    return result.rows;
  }

  async updateMessageMetadata({ message_id, metadata }) {
    const result = await pool.query(
      `
        UPDATE chat_messages
        SET metadata = $1
        WHERE id = $2
          AND sender_type = 'user'
        RETURNING
          id,
          session_id,
          sender_type,
          message_content,
          metadata,
          created_at
      `,
      [metadata, message_id]
    );

    return result.rows[0] || null;
  }

}

export default new ChatMessageModel();