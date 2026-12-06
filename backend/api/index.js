import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS' || req.url.split('?')[0] === '/api/health') return app(req, res);
  try {
    await connectDB();
  } catch (error) {
    res.statusCode = 503;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, message: 'Database unavailable' }));
  }
  return app(req, res);
}
