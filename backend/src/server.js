import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';

const start = async () => {
  try {
    await connectDB();

    const server = app.listen(env.port, () => {
      console.log(`🚀 API running on http://localhost:${env.port}`);
      console.log(`   Health: http://localhost:${env.port}/api/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received, shutting down...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('❌ Failed to start server:', error.message);
    console.error('   Check that MongoDB is running and MONGODB_URI in .env is correct.');
    process.exit(1);
  }
};

start();
