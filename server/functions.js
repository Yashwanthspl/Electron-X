// QuickPaste API — Firebase Cloud Functions Entry Point
import { onRequest } from 'firebase-functions/v2/https';
import dotenv from 'dotenv';

// Load .env (Firebase Functions Gen 2 also auto-loads .env, but this ensures compatibility)
dotenv.config();

import { createApp, connectServices } from './app.js';

// Connect to MongoDB once (reused across warm invocations)
connectServices();

const app = createApp();

// Export as Firebase Cloud Function (Gen 2)
export const api = onRequest(
  {
    region: 'us-central1',
    memory: '512MiB',
    timeoutSeconds: 120,
    maxInstances: 20,
    cors: true,
  },
  app
);
