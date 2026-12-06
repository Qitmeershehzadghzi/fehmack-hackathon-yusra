import { createHash, timingSafeEqual } from 'node:crypto';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authResponse } from '../utils/token.js';

const publicUser = (user) => user.toJSON();

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'customer', inviteCode } = req.body;
  if (role === 'admin') {
    const configured = process.env.ADMIN_INVITE_CODE;
    const hash = (value) => createHash('sha256').update(value).digest();
    if (!configured || typeof inviteCode !== 'string' || !timingSafeEqual(hash(configured), hash(inviteCode))) {
      throw ApiError.forbidden('A valid admin invite code is required');
    }
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict('Email is already registered');

  const user = await User.create({ name, email, password, role });

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: authResponse(user),
  });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  if (!user.isActive) throw ApiError.forbidden('Your account has been deactivated');

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'Logged in successfully',
    data: authResponse(user),
  });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) } });
});

// PATCH /api/auth/me
export const updateMe = asyncHandler(async (req, res) => {
  const { name, email, bio, avatar } = req.body;
  const user = req.user;

  if (email && email.toLowerCase() !== user.email) {
    const taken = await User.findOne({ email: email.toLowerCase(), _id: { $ne: user._id } });
    if (taken) throw ApiError.conflict('Email is already in use');
    user.email = email;
  }
  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (avatar !== undefined) user.avatar = avatar;

  await user.save();

  res.json({ success: true, message: 'Profile updated', data: { user: publicUser(user) } });
});

// PATCH /api/auth/password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully' });
});
