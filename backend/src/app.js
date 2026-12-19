import express from 'express';
import cors from 'cors';
import patientRoutes from './routes/patientRoutes.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import bookingReminderRoutes from './routes/bookingReminderRoutes.js';
import medicalRecordRoutes from './routes/medicalRecordRoutes.js';
import medicalHistoryRoutes from './routes/medicalHistoryRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import patientFeatureRoutes from './routes/patientFeatureRoutes.js';
import chatSessionRoutes from './routes/chatSessionRoutes.js';
import workspaceRoutes from './routes/workspaceRoutes.js';
import adminAccessRoutes from './routes/adminAccessRoutes.js';
import notFoundHandler from './middlewares/notFoundHandler.js';
import errorHandler from './middlewares/errorHandler.js';
import {allowedOrigins,production} from './config/authSecurity.js';

const app = express();

if(production()&&process.env.TRUST_PROXY_HOPS)app.set('trust proxy',Number(process.env.TRUST_PROXY_HOPS));
app.disable('x-powered-by');
app.use(cors({origin:(origin,callback)=>callback(null,!!origin&&allowedOrigins().includes(origin)),credentials:true}));
app.use((_req,res,next)=>{res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});next();});
app.use(express.json({limit: '2mb'}));

app.get('/', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'API Akupunktur Sehat Alami berjalan',
  });
});

app.use('/api/patients', patientRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/booking-reminders', bookingReminderRoutes);
app.use('/api/medical-records', medicalRecordRoutes);
app.use('/api/patient-history', medicalHistoryRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/patient-features', patientFeatureRoutes);
app.use('/api/chat/sessions', chatSessionRoutes);

app.use('/api',adminAccessRoutes);
app.use('/api', workspaceRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
