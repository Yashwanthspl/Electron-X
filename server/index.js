import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './utils/db.js';
import cloudinary, { configureCloudinary } from './utils/cloudinary.js';
import pasteRoutes from './routes/paste.js';
import fileRoutes from './routes/file.js';

// Load environment variables
dotenv.config();

// Configure Cloudinary (must be after dotenv.config)
configureCloudinary();

// Connect to MongoDB
connectDB();

// Verify Cloudinary connection
cloudinary.api.ping()
  .then(() => console.log('✅ Cloudinary connected'))
  .catch((err) => console.error('❌ Cloudinary error:', err.error?.message || err.message));

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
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
  res.json({ status: 'ok', message: 'NoLogin Clone API is running' });
});

// API routes
app.use('/api/paste', pasteRoutes);
app.use('/api/file', fileRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
