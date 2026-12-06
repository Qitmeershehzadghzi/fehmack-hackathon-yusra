import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { body } from 'express-validator';
import {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();
const passwordLength = (field) => body(field).isString().bail().isLength({ min: 6 }).bail()
  .custom((value) => Buffer.byteLength(value) <= 72).withMessage('Password must be at most 72 bytes');
const authLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'production' ? 30 : 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Try again later.' },
});

router.post(
  '/register',
  authLimit,
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
    body('email').isString().bail().trim().isEmail().withMessage('Valid email required'),
    passwordLength('password'),
    body('role').optional().isString().bail().isIn(['customer', 'provider', 'admin']),
    body('inviteCode').optional().isString().bail().isLength({ max: 512 }),
  ],
  validate,
  register
);

router.post(
  '/login',
  authLimit,
  [body('email').isString().bail().trim().isEmail(), body('password').isString().bail().notEmpty()],
  validate,
  login
);

router.get('/me', protect, getMe);

router.patch(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 60 }),
    body('email').optional().isString().bail().trim().isEmail(),
    body('bio').optional().isLength({ max: 300 }),
  ],
  validate,
  updateMe
);

router.patch(
  '/password',
  protect,
  [
    body('currentPassword').isString().bail().notEmpty().withMessage('Current password is required'),
    passwordLength('newPassword'),
  ],
  validate,
  changePassword
);

export default router;
