import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export async function transact(operation) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => operation(session));
  } catch (error) {
    if (error.code === 20) {
      throw new ApiError(503, 'Booking and wallet writes require a MongoDB replica set');
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
