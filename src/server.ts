import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')
});
app.use('/api/', limiter);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.get('/api', (req, res) => {
  res.json({ message: 'ParadiseBME API v1.0', status: 'running' });
});

// Auth Routes
import authRoutes from './routes/auth.routes';
app.use('/api/auth', authRoutes);

// QR Routes (public)
import qrRoutes from './routes/qr.routes';
app.use('/api/qr', qrRoutes);

// Admin Routes
import hospitalRoutes from './routes/hospital.routes';
import branchRoutes from './routes/branch.routes';
import assetRoutes from './routes/asset.routes';
import subscriptionRoutes from './routes/subscription.routes';
import userRoutes from './routes/user.routes';
import userAccessRoutes from './routes/user-access.routes';
app.use('/api/admin/hospitals', hospitalRoutes);
app.use('/api/admin/branches', branchRoutes);
app.use('/api/admin/assets', assetRoutes);
app.use('/api/admin/subscriptions', subscriptionRoutes);
app.use('/api/admin/users', userRoutes);
app.use('/api/admin/users', userAccessRoutes);

// Hospital branches route (nested)
import { BranchController } from './controllers/branch.controller';

import { authMiddleware, requireAdmin } from './middlewares/auth.middleware';
app.get('/api/admin/hospitals/:hospitalId/branches', authMiddleware, requireAdmin, BranchController.getByHospital);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 ParadiseBME Backend Server running on port ${PORT}`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;

