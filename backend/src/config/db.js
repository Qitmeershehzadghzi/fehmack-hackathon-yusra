import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

// Serverless (Vercel) reuses module scope between invocations, so cache the
// connection instead of opening a new pool on every request.
const cached = (global.__mongooseConnection ??= { connection: null, promise: null });

export const connectDB = async () => {
  if (cached.connection) return cached.connection;

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.mongoUri, { serverSelectionTimeoutMS: 10000 })
      .then(() => {
        console.log(`✅ MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
        return mongoose.connection;
      })
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.connection = await cached.promise;
  return cached.connection;
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  cached.connection = null;
  cached.promise = null;
};
