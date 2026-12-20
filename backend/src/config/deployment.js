import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './database.js';
import { production } from './authSecurity.js';
import AppError from '../utils/AppError.js';

export const frontendDist = fileURLToPath(new URL('../../../frontend/dist/', import.meta.url));
const aiServicesEnabled = () => process.env.AI_SERVICES_ENABLED !== 'false';

export function requireAiServices(_req, _res, next) {
  if (!aiServicesEnabled()) {
    throw new AppError('Layanan AI belum diaktifkan pada lingkungan ini.', 503, 'AI_SERVICES_DISABLED');
  }
  next();
}

export function validateDeploymentConfig() {
  if (!production()) return;
  if (!existsSync(resolve(frontendDist, 'index.html'))) {
    throw new Error('Build frontend belum tersedia. Jalankan npm run build di frontend.');
  }
  if (!aiServicesEnabled()) return;

  for (const key of ['AI_SERVICE_URL', 'PREDICTION_SERVICE_URL']) {
    let url;
    try { url = new URL(process.env[key]); }
    catch { throw new Error(`${key} wajib berupa URL layanan internal.`); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      throw new Error(`${key} wajib berupa origin HTTP(S) layanan internal tanpa kredensial.`);
    }
  }

  const keys = ['AI_SERVICE_API_KEY', 'PREDICTION_API_KEY'];
  for (const key of keys) {
    if (!/^[\x21-\x7e]{32,}$/.test(process.env[key] || '') || process.env[key] === process.env.JWT_SECRET) {
      throw new Error(`${key} wajib berisi kunci unik, minimal 32 karakter ASCII tanpa spasi.`);
    }
  }
  if (process.env.AI_SERVICE_API_KEY === process.env.PREDICTION_API_KEY) {
    throw new Error('Layanan AE dan DS memerlukan kunci yang berbeda.');
  }
  if (process.env.PREDICTION_API_ENDPOINT !== '/predict/return-30d') {
    throw new Error('PREDICTION_API_ENDPOINT harus /predict/return-30d.');
  }
}

export async function checkDatabaseSchema() {
  try {
    await pool.query(`SELECT s.revoked_at, a.expires_at, i.code_hash, r.model_version, p.features_snapshot,
       u.profile_email, b.complaint, pt.source_age, p.is_simulated
      FROM auth_sessions s, auth_rate_limits a, admin_invitations i, prediction_runs r,
        return_predictions p, users u, bookings b, patients pt LIMIT 0`);
  } catch (error) {
    if (['42P01', '42703'].includes(error.code)) {
      throw new Error('Skema database belum lengkap. Terapkan migrasi 001–003 sebelum menjalankan aplikasi.');
    }
    throw error;
  }
}
