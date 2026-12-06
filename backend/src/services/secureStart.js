import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';

export const OTP_TTL_MS = 30 * 60 * 1000;
export const MAX_OTP_ATTEMPTS = 5;

export function generateOtp() {
  return String(randomInt(100000, 1000000));
}

export function hashOtp(bookingId, otp) {
  return createHmac('sha256', env.jwtSecret)
    .update(`${String(bookingId)}:${String(otp)}`)
    .digest('hex');
}

export function verifyOtpHash(bookingId, otp, storedHash) {
  if (!storedHash || typeof otp !== 'string') return false;
  const candidate = hashOtp(bookingId, otp.trim());
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
