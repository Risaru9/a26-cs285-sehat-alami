import patientFeatureModel from '../models/patientFeatureModel.js';
import { minimumVisitDates } from '../services/patientFeatureService.js';
import { isPositiveBigIntId } from '../validators/commonValidator.js';

class PatientFeatureController {
  async calculate(req, res) {
    const { patientId } = req.params;

    if (!isPositiveBigIntId(patientId)) {
      return res.status(400).json({
        status: 'failed',
        message: 'ID pasien tidak valid',
      });
    }

    try {
      const feature = await patientFeatureModel.calculateAndSave({
        patient_id: patientId,
        reference_date: req.body.reference_date,
      });

      if (!feature) {
        return res.status(404).json({
          status: 'failed',
          message: 'Pasien tidak ditemukan',
        });
      }

      return res.status(200).json({
        status: 'success',
        message: 'Fitur administratif pasien berhasil dihitung',
        data: {
          ...feature,
          minimum_visit_dates: minimumVisitDates,
        },
      });
    } catch (error) {
      console.error('Gagal menghitung fitur administratif pasien:', error.message);

      return res.status(500).json({
        status: 'failed',
        message: 'Terjadi kesalahan pada server',
      });
    }
  }
}

export default new PatientFeatureController();
