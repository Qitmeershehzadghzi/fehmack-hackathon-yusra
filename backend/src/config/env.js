import dotenv from 'dotenv';

dotenv.config();

const required = (key, fallback) => {
  const value = process.env[key] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required env variable: ${key}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  mongoUri: required('MONGODB_URI', 'mongodb://127.0.0.1:27017/sahulat?replicaSet=rs0'),
  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  trustProxyHops: Number(process.env.TRUST_PROXY_HOPS ?? 0),
};

if (!Number.isSafeInteger(env.trustProxyHops) || env.trustProxyHops < 0) {
  throw new Error('TRUST_PROXY_HOPS must be a non-negative integer');
}

if (!env.jwtSecret.trim()) {
  throw new Error('Missing required env variable: JWT_SECRET');
}

if (env.nodeEnv === 'production' && (env.jwtSecret.length < 32 || env.jwtSecret === 'change-this-to-a-long-random-string')) {
  throw new Error('JWT_SECRET must be set to a strong value in production');
}
