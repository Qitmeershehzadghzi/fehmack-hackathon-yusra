import dotenv from 'dotenv';

dotenv.config();

const required = (key, fallback) => {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required env variable: ${key}`);
  }
  return value;
};

// CLIENT_URL accepts one origin or a comma separated list, e.g.
// "https://my-app.vercel.app,http://localhost:5173"
const parseOrigins = (value) =>
  value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const clientOrigins = parseOrigins(process.env.CLIENT_URL || 'http://localhost:5173');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/hackathon'),
  jwtSecret: required('JWT_SECRET', 'dev-only-secret-change-me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: clientOrigins[0] || 'http://localhost:5173',
  clientOrigins,
  // Allow any https://*.vercel.app origin (preview deployments change on every deploy)
  allowVercelPreviews: (process.env.ALLOW_VERCEL_PREVIEWS || 'true') !== 'false',
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 0),
  admin: {
    name: process.env.ADMIN_NAME || 'Admin',
    email: process.env.ADMIN_EMAIL || 'admin@example.com',
    password: process.env.ADMIN_PASSWORD || 'admin123',
  },
};

if (!Number.isSafeInteger(env.trustProxyHops) || env.trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer');
}

if (env.nodeEnv === 'production' && (env.jwtSecret.length < 32 || env.jwtSecret === 'change-this-to-a-long-random-string')) {
  throw new Error('JWT_SECRET must be set to a strong value in production');
}
