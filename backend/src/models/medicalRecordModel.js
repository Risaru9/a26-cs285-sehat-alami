import pool from '../config/database.js';
import { randomUUID } from 'node:crypto';
import AppError from '../utils/AppError.js';

const saveOneToOne = async (client, table, medicalRecordId, columns, data) => {
  const fields = columns.join(', ');
  const placeholders = columns.map((_, index) => `$${index + 2}`).join(', ');
  const values = columns.map((column) => data[column] ?? null);

  const updatedColumns = columns.filter((column) =>
    Object.hasOwn(data, column)
  );

  const updates = updatedColumns.map(
    (column) => `${column} = EXCLUDED.${column}`
  );

  if (table !== 'medical_record_consents' && updates.length > 0) {
    updates.push('updated_at = CURRENT_TIMESTAMP');
  }

  const conflictAction = updates.length > 0
    ? `DO UPDATE SET ${updates.join(', ')}`
    : 'DO NOTHING';

  await client.query(
    `
      INSERT INTO ${table} (medical_record_id, ${fields})
      VALUES ($1, ${placeholders})
      ON CONFLICT (medical_record_id)
      ${conflictAction}
    `,
    [medicalRecordId, ...values]
  );
};

const saveTreatments = async (client, medicalRecordId, treatments) => {
  await client.query(
    'DELETE FROM medical_record_treatments WHERE medical_record_id = $1',
    [medicalRecordId]
  );

  for (const treatment of treatments) {
    await client.query(
      `
        INSERT INTO medical_record_treatments (
          medical_record_id,
          service_id,
          therapy_type,
          acupuncture_points,
          needle_count,
          duration_minutes,
          electroacupuncture,
          moxibustion,
          additional_actions
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      `,
      [
        medicalRecordId,
        treatment.service_id ?? null,
        treatment.therapy_type,
        treatment.acupuncture_points ?? null,
        treatment.needle_count ?? null,
        treatment.duration_minutes ?? null,
        treatment.electroacupuncture ?? false,
        treatment.moxibustion ?? false,
        treatment.additional_actions ?? null,
      ]
    );
  }
};

const anamnesisColumns = [
  'main_complaint',
  'complaint_duration',
  'complaint_location',
  'pain_level',
  'accompanying_complaints',
  'previous_diseases',
  'allergy_history',
  'current_medications',
  'previous_therapy_history',
];

const examinationColumns = [
  'systolic_pressure',
  'diastolic_pressure',
  'pulse_rate',
  'temperature',
  'physical_examination',
  'tongue_examination',
  'pulse_examination',
  'working_diagnosis',
  'tcm_diagnosis',
];

const evaluationColumns = [
  'patient_response',
  'complaint_changes',
  'side_effects',
  'next_therapy_plan',
  'patient_education',
];

const consentColumns = [
  'consent_given',
  'patient_signed_name',
  'patient_signature_path',
  'practitioner_signed_name',
  'practitioner_signature_path',
  'signed_at',
];

class medicalRecordModel {
  async createMedicalRecord({
    patient_id,
    booking_id,
    service_id,
    practitioner_id,
    recorded_by,
    service_date,
    notes,
    anamnesis,
    examination,
    treatments,
    evaluation,
    consent,
  }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      if (booking_id) {
        const bookingResult = await client.query(
          `
            SELECT patient_id, booking_status
            FROM bookings
            WHERE id = $1
            FOR UPDATE
          `,
          [booking_id]
        );

        const booking = bookingResult.rows[0];

        if (!booking || String(booking.patient_id) !== String(patient_id)) {
          throw new AppError(
            'Booking tidak ditemukan atau bukan milik pasien tersebut',
            400,
            'INVALID_BOOKING'
          );
        }

        if (booking.booking_status === 'cancelled') {
          throw new AppError(
            'Booking yang dibatalkan tidak dapat digunakan untuk rekam medis',
            400,
            'BOOKING_CANCELLED'
          );
        }

        const existingRecordResult = await client.query(
          `
            SELECT id
            FROM medical_records
            WHERE booking_id = $1
            LIMIT 1
          `,
          [booking_id]
        );

        if (existingRecordResult.rows.length > 0) {
          throw new AppError(
            'Booking sudah memiliki rekam medis',
            409,
            'MEDICAL_RECORD_ALREADY_EXISTS'
          );
        }
      }

      const recordCode = `RM-${randomUUID().slice(0, 8).toUpperCase()}`;

      const recordResult = await client.query(
        `
          INSERT INTO medical_records (
            record_code,
            patient_id,
            booking_id,
            service_id,
            practitioner_id,
            recorded_by,
            service_date,
            record_status,
            notes
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft', $8)
          RETURNING id
        `,
        [
          recordCode,
          patient_id,
          booking_id ?? null,
          service_id ?? null,
          practitioner_id ?? null,
          recorded_by,
          service_date,
          notes ?? null,
        ]
      );

      const medicalRecordId = recordResult.rows[0].id;

      if (anamnesis) {
        await saveOneToOne(
          client,
          'medical_record_anamnesis',
          medicalRecordId,
          anamnesisColumns,
          anamnesis
        );
      }

      if (examination) {
        await saveOneToOne(
          client,
          'medical_record_examinations',
          medicalRecordId,
          examinationColumns,
          examination
        );
      }

      if (treatments?.length) {
        await saveTreatments(client, medicalRecordId, treatments);
      }

      if (evaluation) {
        await saveOneToOne(
          client,
          'medical_record_evaluations',
          medicalRecordId,
          evaluationColumns,
          evaluation
        );
      }

      if (consent) {
        await saveOneToOne(
          client,
          'medical_record_consents',
          medicalRecordId,
          consentColumns,
          consent
        );
      }

      await client.query('COMMIT');

      return await this.getMedicalRecordById(medicalRecordId);
    } catch (error) {
      await client.query('ROLLBACK');

      if (
        error.code === '23505' &&
        error.constraint === 'medical_records_booking_id_key'
      ) {
        throw new AppError(
          'Booking sudah memiliki rekam medis',
          409,
          'MEDICAL_RECORD_ALREADY_EXISTS'
        );
      }

      throw error;
    } finally {
      client.release();
    }
  }

  async getMedicalRecords({ patient_id, date_from, date_to }) {
    const query = {
      text: `
        SELECT
          mr.id,
          mr.record_code,
          mr.patient_id,
          p.patient_code,
          p.name AS patient_name,
          mr.booking_id,
          mr.service_id,
          s.service_name,
          mr.practitioner_id,
          pr.name AS practitioner_name,
          mr.service_date::text AS service_date,
          mr.record_status,
          mr.created_at
        FROM medical_records mr
        JOIN patients p ON p.id = mr.patient_id
        LEFT JOIN services s ON s.id = mr.service_id
        LEFT JOIN practitioners pr ON pr.id = mr.practitioner_id
        WHERE ($1::bigint IS NULL OR mr.patient_id = $1)
          AND ($2::date IS NULL OR mr.service_date >= $2)
          AND ($3::date IS NULL OR mr.service_date <= $3)
        ORDER BY mr.service_date DESC, mr.id DESC
      `,
      values: [
        patient_id || null,
        date_from || null,
        date_to || null,
      ],
    };

    const result = await pool.query(query);
    return result.rows;
  }

  async getMedicalRecordById(id) {
    const recordResult = await pool.query(
      `
        SELECT
          mr.id,
          mr.record_code,
          mr.patient_id,
          mr.booking_id,
          mr.service_id,
          mr.practitioner_id,
          mr.recorded_by,
          mr.service_date::text AS service_date,
          mr.record_status,
          mr.notes,
          mr.created_at,
          mr.updated_at,
          p.patient_code,
          p.name AS patient_name,
          p.birth_date::text AS birth_date,
          p.gender,
          p.phone,
          p.address,
          p.occupation,
          s.service_name,
          pr.name AS practitioner_name,
          u.name AS recorded_by_name
        FROM medical_records mr
        JOIN patients p ON p.id = mr.patient_id
        LEFT JOIN services s ON s.id = mr.service_id
        LEFT JOIN practitioners pr ON pr.id = mr.practitioner_id
        JOIN users u ON u.id = mr.recorded_by
        WHERE mr.id = $1
      `,
      [id]
    );

    if (!recordResult.rows[0]) {
      return null;
    }

    const medicalRecord = recordResult.rows[0];

    const [
      anamnesisResult,
      examinationResult,
      treatmentsResult,
      evaluationResult,
      consentResult,
    ] = await Promise.all([
      pool.query(
        'SELECT * FROM medical_record_anamnesis WHERE medical_record_id = $1',
        [id]
      ),
      pool.query(
        'SELECT * FROM medical_record_examinations WHERE medical_record_id = $1',
        [id]
      ),
      pool.query(
        'SELECT * FROM medical_record_treatments WHERE medical_record_id = $1 ORDER BY id',
        [id]
      ),
      pool.query(
        'SELECT * FROM medical_record_evaluations WHERE medical_record_id = $1',
        [id]
      ),
      pool.query(
        'SELECT * FROM medical_record_consents WHERE medical_record_id = $1',
        [id]
      ),
    ]);

    return {
      ...medicalRecord,
      anamnesis: anamnesisResult.rows[0] || null,
      examination: examinationResult.rows[0] || null,
      treatments: treatmentsResult.rows,
      evaluation: evaluationResult.rows[0] || null,
      consent: consentResult.rows[0] || null,
    };
  }

  async updateMedicalRecord(input) {
    const {
      id,
      service_date,
      service_id,
      practitioner_id,
      notes,
      anamnesis,
      examination,
      treatments,
      evaluation,
      consent,
    } = input;

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const existingResult = await client.query(
        `
          SELECT record_status
          FROM medical_records
          WHERE id = $1
          FOR UPDATE
        `,
        [id]
      );

      const existing = existingResult.rows[0];

      if (!existing) {
        await client.query('ROLLBACK');
        return null;
      }

      if (existing.record_status !== 'draft') {
        throw new AppError(
          'Rekam medis yang sudah selesai tidak dapat diubah',
          400,
          'MEDICAL_RECORD_LOCKED'
        );
      }

      const updates = [];
      const updateValues = [];

      const editableFields = {
        service_date,
        service_id,
        practitioner_id,
        notes,
      };

      for (const [column, value] of Object.entries(editableFields)) {
        if (Object.hasOwn(input, column)) {
          updateValues.push(value);
          updates.push(`${column} = $${updateValues.length}`);
        }
      }

      if (updates.length > 0) {
        updateValues.push(id);

        await client.query(
          `
            UPDATE medical_records
            SET ${updates.join(', ')},
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $${updateValues.length}
          `,
          updateValues
        );
      }

      if (anamnesis) {
        await saveOneToOne(
          client,
          'medical_record_anamnesis',
          id,
          anamnesisColumns,
          anamnesis
        );
      }

      if (examination) {
        await saveOneToOne(
          client,
          'medical_record_examinations',
          id,
          examinationColumns,
          examination
        );
      }

      if (treatments !== undefined) {
        await saveTreatments(client, id, treatments);
      }

      if (evaluation) {
        await saveOneToOne(
          client,
          'medical_record_evaluations',
          id,
          evaluationColumns,
          evaluation
        );
      }

      if (consent) {
        await saveOneToOne(
          client,
          'medical_record_consents',
          id,
          consentColumns,
          consent
        );
      }

      await client.query('COMMIT');

      return await this.getMedicalRecordById(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async completeMedicalRecord(id) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const recordResult = await client.query(
        `
          SELECT id, record_status
          FROM medical_records
          WHERE id = $1
          FOR UPDATE
        `,
        [id]
      );

      const record = recordResult.rows[0];

      if (!record) {
        await client.query('ROLLBACK');
        return null;
      }

      if (record.record_status === 'completed') {
        throw new AppError(
          'Rekam medis sudah berstatus completed',
          400,
          'MEDICAL_RECORD_ALREADY_COMPLETED'
        );
      }

      const completenessResult = await client.query(
        `
          SELECT
            EXISTS (
              SELECT 1 FROM medical_record_anamnesis
              WHERE medical_record_id = $1
            ) AS has_anamnesis,
            EXISTS (
              SELECT 1 FROM medical_record_examinations
              WHERE medical_record_id = $1
            ) AS has_examination,
            EXISTS (
              SELECT 1 FROM medical_record_treatments
              WHERE medical_record_id = $1
            ) AS has_treatment,
            EXISTS (
              SELECT 1 FROM medical_record_evaluations
              WHERE medical_record_id = $1
            ) AS has_evaluation,
            EXISTS (
              SELECT 1 FROM medical_record_consents
              WHERE medical_record_id = $1
                AND consent_given = TRUE
            ) AS has_consent
        `,
        [id]
      );

      const completeness = completenessResult.rows[0];

      const missingSections = [];

      if (!completeness.has_anamnesis) missingSections.push('anamnesis');
      if (!completeness.has_examination) missingSections.push('examination');
      if (!completeness.has_treatment) missingSections.push('treatment');
      if (!completeness.has_evaluation) missingSections.push('evaluation');
      if (!completeness.has_consent) missingSections.push('consent');

      if (missingSections.length > 0) {
        throw new AppError(
          `Rekam medis belum lengkap: ${missingSections.join(', ')}`,
          400,
          'MEDICAL_RECORD_INCOMPLETE'
        );
      }

      const updateResult = await client.query(
        `
          UPDATE medical_records
          SET
            record_status = 'completed',
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $1
          RETURNING id, record_code, patient_id, service_date::text AS service_date, record_status, updated_at
        `,
        [id]
      );

      await client.query('COMMIT');

      return updateResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

export default new medicalRecordModel();