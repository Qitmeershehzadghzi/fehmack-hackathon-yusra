import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/error.js';
import { env } from './config/env.js';

const app = express();

app.set('trust proxy', env.trustProxyHops);
app.set('query parser', 'simple');

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') app.use(morgan('dev'));

// Basic abuse protection (generous for development)
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 2000,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later' },
  })
);

app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'Sahulat API',
    docs: '/api/health',
    ready: '/api/ready',
    endpoints: ['/api/auth', '/api/services', '/api/bookings', '/api/wallet', '/api/notifications', '/api/admin/stats'],
  });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

export default app;
