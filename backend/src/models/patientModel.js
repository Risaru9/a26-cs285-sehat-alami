import pool from '../config/database.js';
import { randomUUID } from 'node:crypto';

class patientModel {
  async createPatient({
    name,
    birth_date,
    gender,
    phone,
    address,
    occupation,
    notes,
  }) {
    const patientCode = `RM-${randomUUID().slice(0, 8).toUpperCase()}`;

    const query = {
      text: `
        INSERT INTO patients (
          patient_code,
          name,
          birth_date,
          gender,
          phone,
          address,
          occupation,
          notes
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING
          id,
          patient_code,
          name,
          birth_date::text AS birth_date,
          gender,
          phone,
          address,
          occupation,
          notes,
          created_at
      `,
      values: [
        patientCode,
        name,
        birth_date || null,
        gender || null,
        phone || null,
        address || null,
        occupation || null,
        notes || null,
      ],
    };

    const result = await pool.query(query);
    return result.rows[0];
  }

  async getPatients(search) {
    const query = {
      text: `
        SELECT
          id,
          patient_code,
          name,
          birth_date::text AS birth_date,
          gender,
          phone,
          address,
          occupation,
          created_at
        FROM patients
        WHERE
          $1::text IS NULL
          OR patient_code ILIKE '%' || $1 || '%'
          OR name ILIKE '%' || $1 || '%'
          OR phone ILIKE '%' || $1 || '%'
        ORDER BY created_at DESC
        LIMIT 50
      `,
      values: [search || null],
    };

    const result = await pool.query(query);
    return result.rows;
  }

  async getPatientById(id) {
    const query = {
      text: `
        SELECT
          id,
          patient_code,
          name,
          birth_date::text AS birth_date,
          gender,
          phone,
          address,
          occupation,
          notes,
          created_at,
          updated_at
        FROM patients
        WHERE id = $1
      `,
      values: [id],
    };

    const result = await pool.query(query);
    return result.rows[0];
  }
}

export default new patientModel();