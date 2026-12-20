import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from '../src/config/database.js';
import {newPasswordValid} from '../src/config/authSecurity.js';

dotenv.config();

const createAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_USERNAME, ADMIN_PASSWORD } = process.env;

    if (!ADMIN_NAME || !ADMIN_USERNAME || !ADMIN_PASSWORD) {
      throw new Error('Data Admin belum lengkap di file .env');
    }
    if(!newPasswordValid(ADMIN_PASSWORD))throw new Error('Password Admin minimal 15 karakter dan maksimal 72 byte UTF-8');

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [ADMIN_USERNAME]
    );

    if (existingUser.rows.length > 0) {
      console.log('Username Admin sudah terdaftar');
      return;
    }

    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, 12);

    const result = await pool.query(
      `
        INSERT INTO users (name, username, password, role)
        VALUES ($1, $2, $3, 'admin')
        RETURNING id, name, username, role
      `,
      [ADMIN_NAME, ADMIN_USERNAME, hashedPassword]
    );

    console.log('Akun Admin berhasil dibuat:');
    console.log(result.rows[0]);
  } catch (error) {
    console.error('Gagal membuat Admin:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

createAdmin();
