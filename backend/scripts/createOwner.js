import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from '../src/config/database.js';
import {newPasswordValid} from '../src/config/authSecurity.js';

dotenv.config();

const pendingPassword = '!pending-owner-setup';

const createOwner = async () => {
  try {
    const { OWNER_NAME, OWNER_USERNAME, OWNER_PASSWORD } = process.env;
    const prepare = process.argv.includes('--prepare');

    if (!OWNER_NAME?.trim() || !OWNER_USERNAME || OWNER_NAME.trim().length > 100 || OWNER_USERNAME.length > 50) {
      throw new Error('Isi OWNER_NAME dan OWNER_USERNAME di file .env');
    }
    if (prepare) {
      const { rows } = await pool.query(
        `INSERT INTO users (name, username, password, role, is_active)
         VALUES ($1, $2, $3, 'owner', false) ON CONFLICT (username) DO NOTHING
         RETURNING username`,
        [OWNER_NAME.trim(), OWNER_USERNAME, pendingPassword]
      );
      console.log(rows.length ? `Akun ${rows[0].username} disiapkan dan menunggu password.` : 'Username sudah terdaftar. Akun yang ada dipertahankan.');
      return;
    }
    if (!newPasswordValid(OWNER_PASSWORD)) throw new Error('Password Owner minimal 15 karakter dan maksimal 72 byte UTF-8');

    const hashedPassword = await bcrypt.hash(OWNER_PASSWORD, 12);

    const result = await pool.query(
      `INSERT INTO users (name, username, password, role, is_active)
       VALUES ($1, $2, $3, 'owner', true)
       ON CONFLICT (username) DO UPDATE
       SET name = EXCLUDED.name, password = EXCLUDED.password, is_active = true, updated_at = now()
       WHERE users.role = 'owner' AND users.is_active = false AND users.password = $4
       RETURNING id, name, username, role`,
      [OWNER_NAME.trim(), OWNER_USERNAME, hashedPassword, pendingPassword]
    );
    console.log(result.rowCount ? `Akun Owner ${result.rows[0].username} sudah aktif.` : 'Username sudah terdaftar. Akun yang ada dipertahankan.');
  } catch (error) {
    console.error('Gagal membuat Owner:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

createOwner();
