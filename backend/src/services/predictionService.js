import patientFeatureModel from '../models/patientFeatureModel.js';
import predictionApiService from './predictionApiService.js';

class PredictionService {
  async preparePredictionBatch({ reference_date }) {
    const features = await patientFeatureModel.calculateAndSaveForAll({
      reference_date,
    });

    const eligibleFeatures = features.filter(
      (feature) => feature.data_sufficient
    );

    const insufficientFeatures = features.filter(
      (feature) => !feature.data_sufficient
    );

    return {
      reference_date,
      total_patients: features.length,
      eligible_patients: eligibleFeatures.length,
      insufficient_patients: insufficientFeatures.length,
      eligible_features: eligibleFeatures,
    };
  }

  async requestPrediction({ payload }) {
    return predictionApiService.predictReturnProbability(payload);
  }

  async processPatientPrediction({ patient_id, reference_date }) {
    const feature = await patientFeatureModel.calculateAndSave({
      patient_id,
      reference_date,
    });

    if (!feature) {
      return {
        status: 'skipped',
        reason: 'PATIENT_NOT_FOUND',
      };
    }

    if (!feature.data_sufficient) {
      return {
        status: 'skipped',
        reason: 'INSUFFICIENT_VISIT_DATA',
        feature,
      };
    }

    return {
      status: 'ready',
      message: 'Fitur pasien siap dikirim ke layanan prediksi',
      feature,
    };
  }
}

export default new PredictionService();