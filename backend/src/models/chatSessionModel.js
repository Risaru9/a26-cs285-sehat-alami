import pool from '../config/database.js';

class ChatSessionModel {
  async createSession({ user_id, session_title }) {
    const result = await pool.query(
      `
        INSERT INTO chat_sessions (user_id, session_title)
        VALUES ($1, $2)
        RETURNING
          id,
          session_title,
          is_active,
          created_at,
          updated_at
      `,
      [user_id, session_title || null]
    );

    return result.rows[0];
  }

  async getSessionsByUser(user_id) {
    const result = await pool.query(
      `
        SELECT
          id,
          session_title,
          is_active,
          created_at,
          updated_at
        FROM chat_sessions
        WHERE user_id = $1
        ORDER BY updated_at DESC, id DESC
      `,
      [user_id]
    );

    return result.rows;
  }

  async getMessagesBySession({ session_id, user_id }) {
    const result = await pool.query(
      `
        SELECT
          s.id AS session_id,
          s.session_title,
          s.is_active,
          s.created_at AS session_created_at,
          s.updated_at AS session_updated_at,
          COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'id', m.id,
                'sender_type', m.sender_type,
                'message_content', m.message_content,
                'citations', m.citations,
                'metadata', jsonb_build_object(
                  'intent',m.metadata->'intent',
                  'ai_status',m.metadata->'ai_status',
                  'is_simulated',m.metadata->'is_simulated',
                  'generation_provider',m.metadata->'generation_provider',
                  'generation_model',m.metadata->'generation_model'
                ),
                'created_at', m.created_at
              )
              ORDER BY m.created_at, m.id
            ) FILTER (
              WHERE m.id IS NOT NULL
                AND m.sender_type <> 'system'
            ),
            '[]'::jsonb
          ) AS messages
        FROM chat_sessions s
        LEFT JOIN chat_messages m ON m.session_id = s.id
        WHERE s.id = $1
          AND s.user_id = $2
        GROUP BY s.id
      `,
      [session_id, user_id]
    );

    return result.rows[0] || null;
  }

  async getSessionByIdAndUser({ session_id, user_id }) {
    const result = await pool.query(
      `
        SELECT
          id,
          user_id,
          session_title,
          is_active
        FROM chat_sessions
        WHERE id = $1
          AND user_id = $2
      `,
      [session_id, user_id]
    );

    return result.rows[0] || null;
  }
}

export default new ChatSessionModel();
