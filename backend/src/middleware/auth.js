import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { User } from '../models/User.js';

export async function authenticateToken(token) {
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw ApiError.unauthorized('Not authorized, token missing, invalid or expired');
  }
  if (!mongoose.isObjectIdOrHexString(decoded?.id) || !Number.isFinite(decoded.exp)) {
    throw ApiError.unauthorized('Invalid token');
  }
  const user = await User.findById(decoded.id);
  if (!user?.isActive) throw ApiError.unauthorized('User no longer active');
  return { user, expiresAt: decoded.exp * 1000 };
}

export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  const { user } = await authenticateToken(token);
  req.user = user;
  next();
});

export const authorize = (...roles) => (req, _res, next) => {
  if (!req.user) return next(ApiError.unauthorized());
  if (!roles.includes(req.user.role)) return next(ApiError.forbidden('Role is not allowed here'));
  next();
};
