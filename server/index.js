// QuickPaste API — Local Development Server
import dotenv from 'dotenv';

// Load environment variables (must be before app.js imports use them)
dotenv.config();

import { createApp, connectServices } from './app.js';

const app = createApp();
const PORT = process.env.PORT || 5000;

// Start server immediately, connect to MongoDB in background
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  connectServices();
});
