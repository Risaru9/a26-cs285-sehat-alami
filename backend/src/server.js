import dotenv from 'dotenv';

dotenv.config();

const { default: app } = await import('./app.js');
const { default: pool } = await import('./config/database.js');
const {validateAuthConfig}=await import('./config/authSecurity.js');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateAuthConfig();
    await pool.query('SELECT 1');

    console.log('Database PostgreSQL berhasil terhubung');

    app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
      console.log(`Server berjalan pada port ${PORT}`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan database:', error.message);
    process.exit(1);
  }
};

startServer();
