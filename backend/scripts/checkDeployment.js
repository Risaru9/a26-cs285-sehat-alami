import 'dotenv/config';
import pool from '../src/config/database.js';
import aiClient from '../src/config/aiClient.js';
import predictionClient from '../src/config/predictionClient.js';
import { validateAuthConfig } from '../src/config/authSecurity.js';
import { checkDatabaseSchema, validateDeploymentConfig } from '../src/config/deployment.js';
import { validateServiceConfig } from '../src/config/serviceFlags.js';

const date = '2026-12-08';

async function check(label, run) {
  try {
    const details = await run();
    console.log(`${label}: OK${details ? ` (${details})` : ''}`);
  } catch (error) {
    process.exitCode = 1;
    const status = error.response?.status;
    console.error(`${label}: GAGAL${status ? ` (HTTP ${status})` : ''}.`);
  }
}

try {
  validateAuthConfig();
  validateDeploymentConfig();
  const enabled = validateServiceConfig();
  if (!enabled.ae) console.log('AE: SKIP (disabled)');
  if (!enabled.ds) console.log('DS: SKIP (disabled)');

  await Promise.all([
    check('PostgreSQL dan migrasi', checkDatabaseSchema),
    ...(enabled.ae ? [check('AE dan model lokal terpasang', async () => {
      await aiClient.get('/ready', { timeout: 6000 });
    })] : []),
    ...(enabled.ds ? [check('Inferensi DS dengan data sintetis', async () => {
      const { data: readiness } = await predictionClient.get('/health', { timeout: 8000 });
      if (!readiness.model_loaded || !readiness.model_version) throw new Error('Model DS belum dimuat.');
      const { data: score } = await predictionClient.post('/predict/return-30d', {
        patient_id: 1, reference_date: date, data_sufficient: true,
        features: { distinct_visit_count: 3, days_since_last_visit: 7, median_visit_interval_days: 14 },
      }, { timeout: 10000 });
      if (score.model_version !== readiness.model_version || score.data_status !== 'sufficient'
          || !Number.isFinite(score.score) || score.score < 0 || score.score > 1) throw new Error('Kontrak prediksi tidak cocok.');
      return score.model_version;
    })] : []),
    ...(enabled.ae ? [check('Qwen RAG dengan sumber', async () => {
      const { data } = await aiClient.post('/chat/answer', { question: 'Berapa menit sebelum jadwal booking pengingat disiapkan?' });
      if (data.status !== 'answered' || data.generation_provider !== 'qwen' || !data.sources?.some(source => source.id === 'demo-reminder')) {
        throw new Error('Respons RAG belum terverifikasi.');
      }
      return data.generation_model;
    }),
    check('Gemini dengan ringkasan sintetis', async () => {
      const { data } = await aiClient.post('/chat/answer', {
        question: 'Bagaimana performa bisnis bulan ini dan apa yang perlu diprioritaskan?',
        context: {
          generated_at: date + 'T12:00:00+07:00', is_simulated: true,
          period: { date_from: '2026-12-01', date_to: date },
          metrics: { total_bookings: 20, absent_bookings: 2, completed_visits: 15 },
        },
      });
      if (data.status !== 'answered' || data.generation_provider !== 'gemini') throw new Error('Gemini tidak menghasilkan rekomendasi yang valid.');
      return data.generation_model;
    })] : []),
  ]);
} catch (error) {
  console.error(`Konfigurasi deployment: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
