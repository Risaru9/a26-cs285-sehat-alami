import pool from '../config/database.js';

class PredictionModel {
  async getPredictionByPatientAndDate({
    patient_id,
    reference_date,
    model_version,
  }) {
    const result = await pool.query(
      `
        SELECT *
        FROM return_predictions
        WHERE patient_id = $1
          AND reference_date = $2
          AND model_version = $3
        LIMIT 1
      `,
      [patient_id, reference_date, model_version]
    );

    return result.rows[0] || null;
  }

  async createProcessingPrediction({
    patient_id,
    feature_id,
    model_version,
    reference_date,
    prediction_window_days = 30,
  }) {
    const result = await pool.query(
      `
        INSERT INTO return_predictions (
          patient_id,
          feature_id,
          model_version,
          reference_date,
          prediction_window_days,
          data_sufficient,
          prediction_status
        )
        VALUES ($1, $2, $3, $4, $5, TRUE, 'processing')
        RETURNING
          id,
          patient_id,
          feature_id,
          model_version,
          reference_date::text AS reference_date,
          prediction_window_days,
          return_probability,
          potential_customer,
          data_sufficient,
          prediction_status,
          prediction_reason,
          error_message,
          created_at,
          completed_at
      `,
      [
        patient_id,
        feature_id,
        model_version,
        reference_date,
        prediction_window_days,
      ]
    );

    return result.rows[0];
  }

  async completePrediction({
    prediction_id,
    return_probability,
    potential_customer,
    prediction_reason = null,
  }) {
    const result = await pool.query(
      `
        UPDATE return_predictions
        SET
          return_probability = $2,
          potential_customer = $3,
          prediction_reason = $4,
          prediction_status = 'success',
          error_message = NULL,
          completed_at = NOW()
        WHERE id = $1
          AND prediction_status = 'processing'
        RETURNING *
      `,
      [
        prediction_id,
        return_probability,
        potential_customer,
        prediction_reason,
      ]
    );

    return result.rows[0] || null;
  }

  async failPrediction({ prediction_id, error_message }) {
    const result = await pool.query(
      `
        UPDATE return_predictions
        SET
          prediction_status = 'failed',
          error_message = $2,
          completed_at = NOW()
        WHERE id = $1
          AND prediction_status = 'processing'
        RETURNING *
      `,
      [prediction_id, error_message]
    );

    return result.rows[0] || null;
  }

  async getPredictionById(prediction_id) {
    const result = await pool.query(
      `
        SELECT *
        FROM return_predictions
        WHERE id = $1
      `,
      [prediction_id]
    );

    return result.rows[0] || null;
  }
}

export default new PredictionModel();