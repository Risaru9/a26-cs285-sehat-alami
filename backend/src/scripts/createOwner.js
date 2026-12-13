import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';

dotenv.config();

const createOwner = async () => {
  try {
    const { OWNER_NAME, OWNER_USERNAME, OWNER_PASSWORD } = process.env;

    if (!OWNER_NAME || !OWNER_USERNAME || !OWNER_PASSWORD) {
      throw new Error('Data Owner belum lengkap di file .env');
    }

    const existingUser = await pool.query(
      'SELECT id FROM users WHERE username = $1',
      [OWNER_USERNAME]
    );

    if (existingUser.rows.length > 0) {
      console.log('Username Owner sudah terdaftar');
      return;
    }

    const hashedPassword = await bcrypt.hash(OWNER_PASSWORD, 12);

    const result = await pool.query(
      `INSERT INTO users (name, username, password, role)
       VALUES ($1, $2, $3, 'owner')
       RETURNING id, name, username, role`,
      [OWNER_NAME, OWNER_USERNAME, hashedPassword]
    );

    console.log('Akun Owner berhasil dibuat:');
    console.log(result.rows[0]);
  } catch (error) {
    console.error('Gagal membuat Owner:', error.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

createOwner();