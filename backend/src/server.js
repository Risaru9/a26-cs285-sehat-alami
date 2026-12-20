import dotenv from 'dotenv';

dotenv.config();

const { default: app } = await import('./app.js');
const {validateAuthConfig}=await import('./config/authSecurity.js');
const {checkDatabaseSchema,validateDeploymentConfig}=await import('./config/deployment.js');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    validateAuthConfig();
    validateDeploymentConfig();
    await checkDatabaseSchema();

    console.log('Database PostgreSQL berhasil terhubung');

    app.listen(PORT, process.env.HOST || '0.0.0.0', () => {
      console.log(`Server berjalan pada port ${PORT}`);
    });
  } catch (error) {
    console.error('Backend gagal dimulai:', error.message);
    process.exit(1);
  }
};

startServer();
