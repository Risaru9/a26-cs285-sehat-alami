import pool from '../config/database.js';
import { calculatePatientFeatures } from '../services/patientFeatureService.js';

class PatientFeatureModel {
  async calculateAndSave({ patient_id, reference_date }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const patientResult = await client.query(
        'SELECT id FROM patients WHERE id = $1',
        [patient_id]
      );

      if (patientResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const visitsResult = await client.query(
        `
          SELECT DISTINCT service_date::text AS service_date
          FROM medical_records
          WHERE patient_id = $1
            AND record_status = 'completed'
            AND service_date <= $2::date
          ORDER BY service_date
        `,
        [patient_id, reference_date]
      );

      const features = calculatePatientFeatures({
        visitDates: visitsResult.rows.map((row) => row.service_date),
        referenceDate: reference_date,
      });

      const featureResult = await client.query(
        `
          INSERT INTO patient_features (
            patient_id,
            reference_date,
            distinct_visit_count,
            days_since_last_visit,
            median_visit_interval_days,
            data_sufficient
          )
          VALUES ($1, $2, $3, $4, $5, $6)
          ON CONFLICT (patient_id, reference_date) DO UPDATE SET
            distinct_visit_count = EXCLUDED.distinct_visit_count,
            days_since_last_visit = EXCLUDED.days_since_last_visit,
            median_visit_interval_days = EXCLUDED.median_visit_interval_days,
            data_sufficient = EXCLUDED.data_sufficient
          RETURNING
            id,
            patient_id,
            reference_date::text AS reference_date,
            distinct_visit_count,
            days_since_last_visit,
            median_visit_interval_days,
            data_sufficient,
            created_at
        `,
        [
          patient_id,
          features.reference_date,
          features.distinct_visit_count,
          features.days_since_last_visit,
          features.median_visit_interval_days,
          features.data_sufficient,
        ]
      );

      await client.query('COMMIT');
      return featureResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async calculateAndSaveForAll({ reference_date }) {
    const patientsResult = await pool.query(
      `
        SELECT id
        FROM patients
        ORDER BY id
      `
    );

    const results = [];

    for (const patient of patientsResult.rows) {
      const feature = await this.calculateAndSave({
        patient_id: patient.id,
        reference_date,
      });

      if (feature) {
        results.push(feature);
      }
    }

    return results;
  }
}

export default new PatientFeatureModel();