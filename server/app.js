// Shared Express app setup — used by both local server (index.js) and Firebase Functions (functions.js)
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB from './utils/db.js';
import cloudinary, { configureCloudinary } from './utils/cloudinary.js';
import pasteRoutes from './routes/paste.js';
import fileRoutes from './routes/file.js';

/**
 * Create and configure the Express app.
 * @returns {express.Application}
 */
export function createApp() {
  // Configure Cloudinary
  configureCloudinary();

  // Verify Cloudinary connection
  cloudinary.api.ping()
    .then(() => console.log('✅ Cloudinary connected'))
    .catch((err) => console.error('❌ Cloudinary error:', err.error?.message || err.message));

  const app = express();

  // Security middleware
  app.use(helmet());

  // CORS configuration
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:5000',
    'https://yashwanthspl.github.io',
    'https://quickpastee.web.app',
    'https://quickpaste-63f83.web.app',
    'https://quickpaste-63f83.firebaseapp.com',
    process.env.CLIENT_URL,
  ].filter(Boolean);

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.some(o => origin.startsWith(o))) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  }));

  // Body parsing middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
    max: parseInt(process.env.RATE_LIMIT_MAX) || 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' },
  });
  app.use('/api', limiter);

  // Health check route
  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      message: 'QuickPaste API is running',
      mongoState: mongoose.connection.readyState,
      hasMongo: !!process.env.MONGO_URI,
      hasCloudinary: !!process.env.CLOUDINARY_CLOUD_NAME,
    });
  });

  // API routes
  app.use('/api/paste', pasteRoutes);
  app.use('/api/file', fileRoutes);

  // Global error handler
  app.use((err, req, res, next) => {
    console.error('Unhandled error:', err.message);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

/**
 * Connect to external services (MongoDB).
 */
export function connectServices() {
  connectDB();
}
