import dotenv from 'dotenv';
import app from './app.js';
import pool from './config/database.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await pool.query('SELECT 1');

    console.log('Database Supabase berhasil terhubung');

    app.listen(PORT, () => {
      console.log(`Server berjalan pada port ${PORT}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan database:', error.message);
    process.exit(1);
  }
};

startServer();