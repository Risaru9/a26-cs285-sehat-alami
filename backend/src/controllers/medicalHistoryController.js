import medicalHistoryModel from '../models/medicalHistoryModel.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

class MedicalHistoryController {
    async getPatientHistory(req, res) {
        try {
            const { patientId } = req.params;

            if (!isPositiveBigIntId(patientId)) {
                return res.status(400).json({
                    status: 'failed',
                    message: 'ID pasien tidak valid',
                    errors: [],
                });
            }

            const history = await medicalHistoryModel.getPatientHistory(
                patientId
            );

            if (!history) {
                return res.status(404).json({
                    status: 'failed',
                    message: 'Pasien tidak ditemukan',
                    errors: [],
                });
            }

            return res.status(200).json({
                status: 'success',
                message: 'Riwayat rekam medis pasien berhasil diambil',
                data: history,
            });
        } catch (error) {
            console.error('Get patient history error:', error.message);

            return res.status(500).json({
                status: 'failed',
                message: 'Terjadi kesalahan pada server',
                errors: [],
            });
        }
    }
}

export default new MedicalHistoryController();