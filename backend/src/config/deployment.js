import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import pool from './database.js';
import { production } from './authSecurity.js';
import AppError from '../utils/AppError.js';
import { getServiceFlags, validateServiceConfig } from './serviceFlags.js';

export const frontendDist = fileURLToPath(new URL('../../../frontend/dist/', import.meta.url));
export function requireAeService(_req, _res, next) {
  if (!getServiceFlags().ae) {
    throw new AppError('Layanan AI belum diaktifkan pada lingkungan ini.', 503, 'AI_SERVICES_DISABLED');
  }
  next();
}

export function requireDsService(_req, _res, next) {
  if (!getServiceFlags().ds) {
    throw new AppError('Layanan prediksi belum diaktifkan pada lingkungan ini.', 503, 'AI_SERVICES_DISABLED');
  }
  next();
}

export function validateDeploymentConfig() {
  // Validate flag syntax in all modes; require remote secrets/config only in production.
  getServiceFlags();
  if (!production()) return;
  if (!existsSync(resolve(frontendDist, 'index.html'))) {
    throw new Error('Build frontend belum tersedia. Jalankan npm run build di frontend.');
  }
  validateServiceConfig();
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
