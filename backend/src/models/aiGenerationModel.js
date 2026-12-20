import pool from '../config/database.js';

const safeFailureMessages = {
  timeout: 'Permintaan ke layanan AI melewati batas waktu',
  provider_unavailable: 'Layanan AI tidak tersedia',
  invalid_response: 'Respons layanan AI tidak dapat diproses',
  policy_rejected: 'Permintaan tidak dapat diproses berdasarkan kebijakan',
};

class AiGenerationModel {
  async startGeneration({
    session_id,
    user_id,
    prompt_message_id,
    provider,
    model_name,
    generation_type,
  }) {
    const result = await pool.query(
      `
        INSERT INTO ai_generations (
          session_id,
          user_id,
          prompt_message_id,
          provider,
          model_name,
          generation_type
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING
          id,
          session_id,
          user_id,
          prompt_message_id,
          provider,
          model_name,
          generation_type,
          generation_status,
          started_at
      `,
      [
        session_id,
        user_id,
        prompt_message_id ?? null,
        provider,
        model_name,
        generation_type ?? null,
      ]
    );

    return result.rows[0];
  }

  async completeGeneration({
    id,
    response_message_id,
    prompt_tokens,
    completion_tokens,
  }) {
    const result = await pool.query(
      `
        UPDATE ai_generations
        SET
          generation_status = 'success',
          response_message_id = $2,
          prompt_tokens = $3,
          completion_tokens = $4,
          completed_at = CURRENT_TIMESTAMP,
          error_message = NULL
        WHERE id = $1
          AND generation_status = 'processing'
        RETURNING id, generation_status, completed_at
      `,
      [
        id,
        response_message_id ?? null,
        prompt_tokens ?? null,
        completion_tokens ?? null,
      ]
    );

    return result.rows[0] || null;
  }

  async failGeneration({ id, failure_type }) {
    const errorMessage = Object.hasOwn(safeFailureMessages, failure_type)
      ? safeFailureMessages[failure_type]
      : null;

    if (!errorMessage) {
      throw new TypeError('Jenis kegagalan generasi tidak dikenal');
    }

    const result = await pool.query(
      `
        UPDATE ai_generations
        SET
          generation_status = 'failed',
          error_message = $2,
          completed_at = CURRENT_TIMESTAMP
        WHERE id = $1
          AND generation_status = 'processing'
        RETURNING id, generation_status, completed_at
      `,
      [id, errorMessage]
    );

    return result.rows[0] || null;
  }
}

export default new AiGenerationModel();
