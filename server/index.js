// NoLogin Clone API Server
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB from './utils/db.js';
import cloudinary, { configureCloudinary } from './utils/cloudinary.js';
import pasteRoutes from './routes/paste.js';
import fileRoutes from './routes/file.js';

// Load environment variables
dotenv.config();

// Configure Cloudinary (must be after dotenv.config)
configureCloudinary();

// Verify Cloudinary connection
cloudinary.api.ping()
  .then(() => console.log('✅ Cloudinary connected'))
  .catch((err) => console.error('❌ Cloudinary error:', err.error?.message || err.message));

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'https://yashwanthspl.github.io',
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
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000, // 15 minutes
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
    message: 'NoLogin Clone API is running',
    mongoState: mongoose.connection.readyState,
    // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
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

// Start server immediately, connect to MongoDB in background
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  // Connect to MongoDB after server starts (non-blocking)
  connectDB();
});
