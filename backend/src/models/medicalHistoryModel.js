import pool from '../config/database.js';

class MedicalHistoryModel {
    async getPatientHistory(patientId) {
        const patientQuery = {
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
                    created_at
                FROM patients
                WHERE id = $1
            `,
            values: [patientId],
        };

        const patientResult = await pool.query(patientQuery);

        if (patientResult.rows.length === 0) {
            return null;
        }

        const historyQuery = {
            text: `
                SELECT
                    mr.id,
                    mr.record_code,
                    mr.booking_id,
                    mr.service_id,
                    mr.practitioner_id,
                    mr.recorded_by,
                    mr.service_date::text AS service_date,
                    mr.record_status,
                    mr.notes,
                    mr.created_at,

                    s.service_name,
                    p.name AS practitioner_name,
                    u.name AS recorded_by_name,

                    CASE
                        WHEN a.id IS NULL THEN NULL
                        ELSE jsonb_build_object(
                            'main_complaint', a.main_complaint,
                            'complaint_duration', a.complaint_duration,
                            'complaint_location', a.complaint_location,
                            'pain_level', a.pain_level,
                            'accompanying_complaints', a.accompanying_complaints,
                            'previous_diseases', a.previous_diseases,
                            'allergy_history', a.allergy_history,
                            'current_medications', a.current_medications,
                            'previous_therapy_history', a.previous_therapy_history
                        )
                    END AS anamnesis,

                    CASE
                        WHEN e.id IS NULL THEN NULL
                        ELSE jsonb_build_object(
                            'systolic_pressure', e.systolic_pressure,
                            'diastolic_pressure', e.diastolic_pressure,
                            'pulse_rate', e.pulse_rate,
                            'temperature', e.temperature,
                            'physical_examination', e.physical_examination,
                            'tongue_examination', e.tongue_examination,
                            'pulse_examination', e.pulse_examination,
                            'working_diagnosis', e.working_diagnosis,
                            'tcm_diagnosis', e.tcm_diagnosis
                        )
                    END AS examination,

                    COALESCE(
                        treatment_data.treatments,
                        '[]'::jsonb
                    ) AS treatments,

                    CASE
                        WHEN ev.id IS NULL THEN NULL
                        ELSE jsonb_build_object(
                            'patient_response', ev.patient_response,
                            'complaint_changes', ev.complaint_changes,
                            'side_effects', ev.side_effects,
                            'next_therapy_plan', ev.next_therapy_plan,
                            'patient_education', ev.patient_education
                        )
                    END AS evaluation,

                    CASE
                        WHEN c.id IS NULL THEN NULL
                        ELSE jsonb_build_object(
                            'consent_given', c.consent_given,
                            'patient_signed_name', c.patient_signed_name,
                            'patient_signature_path', c.patient_signature_path,
                            'practitioner_signed_name', c.practitioner_signed_name,
                            'practitioner_signature_path', c.practitioner_signature_path,
                            'signed_at', c.signed_at
                        )
                    END AS consent

                FROM medical_records mr

                LEFT JOIN services s
                    ON mr.service_id = s.id

                LEFT JOIN practitioners p
                    ON mr.practitioner_id = p.id

                LEFT JOIN users u
                    ON mr.recorded_by = u.id

                LEFT JOIN medical_record_anamnesis a
                    ON mr.id = a.medical_record_id

                LEFT JOIN medical_record_examinations e
                    ON mr.id = e.medical_record_id

                LEFT JOIN medical_record_evaluations ev
                    ON mr.id = ev.medical_record_id

                LEFT JOIN medical_record_consents c
                    ON mr.id = c.medical_record_id

                LEFT JOIN LATERAL (
                    SELECT
                        jsonb_agg(
                            jsonb_build_object(
                                'id', mrt.id,
                                'service_id', mrt.service_id,
                                'therapy_type', mrt.therapy_type,
                                'acupuncture_points', mrt.acupuncture_points,
                                'needle_count', mrt.needle_count,
                                'duration_minutes', mrt.duration_minutes,
                                'electroacupuncture', mrt.electroacupuncture,
                                'moxibustion', mrt.moxibustion,
                                'additional_actions', mrt.additional_actions
                            )
                            ORDER BY mrt.id
                        ) AS treatments
                    FROM medical_record_treatments mrt
                    WHERE mrt.medical_record_id = mr.id
                ) treatment_data ON TRUE

                WHERE
                    mr.patient_id = $1
                    AND mr.record_status = 'completed'

                ORDER BY
                    mr.service_date DESC,
                    mr.id DESC
            `,
            values: [patientId],
        };

        const historyResult = await pool.query(historyQuery);

        const visits = historyResult.rows;

        return {
            patient: patientResult.rows[0],
            total_visits: visits.length,
            first_visit_date: visits.length
                ? visits[visits.length - 1].service_date
                : null,
            last_visit_date: visits.length
                ? visits[0].service_date
                : null,
            visits,
        };
    }
}

export default new MedicalHistoryModel();