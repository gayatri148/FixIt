import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultCategories } from './services/categoryService.js';

async function startServer() {
  try {
    await connectDB();
    await ensureDefaultCategories();
    const app = createApp();
    app.listen(env.port, () => {
      console.log(`FixIt API server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start FixIt server:', err);
    process.exit(1);
  }
}

startServer();
