import pg from 'pg';
import dotenv from 'dotenv';
import { readFileSync } from 'node:fs';

dotenv.config();

const { Pool } = pg;

let caCertificate;
try {
  caCertificate = readFileSync(
    process.env.DB_CA_CERT_PATH ||
      new URL('../../certs/prod-ca-2021.crt', import.meta.url),
    'utf8'
  );
} catch (error) {
  if (process.env.DB_CA_CERT_PATH || error.code !== 'ENOENT') {
    throw error;
  }
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.LOCAL_INTEGRATION_DB === 'true' && ['127.0.0.1','localhost'].includes(new URL(process.env.DATABASE_URL).hostname) ? false : caCertificate
    ? { ca: caCertificate, rejectUnauthorized: true }
    : { rejectUnauthorized: true },
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (error) => {
  console.error('Unexpected database error:', error.message);
});

export default pool;