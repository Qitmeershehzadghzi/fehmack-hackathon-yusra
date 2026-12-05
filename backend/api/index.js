import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

// Vercel runs this as a serverless function: connect lazily so /api/health and
// /api/ready still answer with a clear status when MongoDB is unreachable.
app.use(async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    next(error);
  }
});

export default app;
