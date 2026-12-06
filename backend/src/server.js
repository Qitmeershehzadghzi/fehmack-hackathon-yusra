import { createServer } from 'node:http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { attachRealtime } from './services/realtime.js';
import { User } from './models/User.js';
import { Application, Availability, Booking, Counter, Message, Notification, Payment, Review, Service, Wallet } from './models/Sahulat.js';

async function start() {
  await connectDB();
  await Promise.all([User, Application, Availability, Booking, Counter, Message, Notification, Payment, Review, Service, Wallet]
    .map((model) => model.init()));

  const server = createServer(app);
  const io = attachRealtime(server);
  server.listen(env.port, () => console.log('Sahulat API and Socket.IO listening on port ' + env.port));

  const shutdown = () => {
    setTimeout(() => process.exit(1), 10000).unref();
    io.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

start().catch((error) => {
  console.error('Failed to start Sahulat:', error.message);
  process.exit(1);
});
