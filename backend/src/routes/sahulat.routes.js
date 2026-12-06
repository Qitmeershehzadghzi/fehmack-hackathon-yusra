import { Router } from 'express';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { body, header, param, query } from 'express-validator';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';
import { createBooking, listBookings, getBooking, changeStatus, bookingViews } from '../controllers/booking.controller.js';
import { getWallet, getReceipt, payBooking } from '../controllers/wallet.controller.js';
import {
  submitApplication, ownApplication, readDocument, reviewApplication, listApplications,
  createService, listServices,
} from '../controllers/provider.controller.js';
import {
  trackPublicBooking, submitReview, listServiceReviews,
  getAvailability, updateAvailability, exportAdminReport,
} from '../controllers/stretch.controller.js';
import {
  getRecommendedServices, getBookingOtp, verifyBookingOtp,
  listBookingMessages, sendBookingMessage, assistantQuery,
} from '../controllers/innovations.controller.js';
import { Booking, Notification, Payment, categories, statuses } from '../models/Sahulat.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { getPagination, paginated, searchFilter } from '../utils/pagination.js';

const router = Router();
const assistantLimit = rateLimit({
  windowMs: 60_000,
  limit: 8,
  keyGenerator: (req) => String(req.user._id),
  message: { success: false, message: 'Please wait a minute before asking again.' },
});
const provider = authorize('provider');
const customer = authorize('customer', 'user');
const admin = authorize('admin');
const participants = authorize('customer', 'user', 'provider', 'admin');
const id = param('id').isMongoId();
const text = (name, max) => body(name).isString().bail().trim().isLength({ min: 1, max });
const filterBy = (name, values) => query(name).optional().isString().bail().isIn(values);
const search = query('search').optional().isString().bail().trim().isLength({ max: 100 });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 1, fields: 1, parts: 3, fileSize: 5 * 1024 * 1024, fieldSize: 4096 },
});

router.get('/services', filterBy('category', categories), search, validate, listServices);
router.get('/services/recommended', filterBy('category', categories), search, validate, getRecommendedServices);
router.get('/services/:id/reviews', id, validate, listServiceReviews);
router.post('/services', protect, provider, text('name', 100), body('category').isString().bail().isIn(categories),
  body('price').custom((value) => Number.isSafeInteger(value) || typeof value === 'string').bail().isInt({ min: 1, max: 1000000 }).toInt(), validate, createService);

router.get('/providers/availability', protect, provider, getAvailability);
router.put('/providers/availability', protect, provider, body('availability').isObject(), validate, updateAvailability);

router.post('/providers/applications', protect, provider, upload.single('document'),
  text('description', 1000), validate, submitApplication);
router.get('/providers/applications/me', protect, provider, ownApplication);
router.get('/providers/applications/:id/document', protect, authorize('provider', 'admin'), id, validate, readDocument);
router.get('/admin/provider-applications', protect, admin,
  filterBy('status', ['pending', 'verified', 'rejected']), validate, listApplications);
router.patch('/admin/provider-applications/:id', protect, admin, id,
  body('status').isString().bail().isIn(['verified', 'rejected']), text('reason', 500).optional(), validate, reviewApplication);

router.post('/bookings', protect, customer, body('serviceId').isString().bail().isMongoId(),
  text('area', 80).toLowerCase(), text('address', 300),
  body('scheduledAt').isString().bail().isISO8601({ strict: true }).matches(/T.*(Z|[+-]\d{2}:\d{2})$/),
  validate, createBooking);
router.get('/bookings/track/:trackingNumber',
  param('trackingNumber').isString().bail().trim().isLength({ min: 4, max: 40 }), validate, trackPublicBooking);
router.get('/bookings', protect, participants, filterBy('status', statuses), validate, listBookings);
router.get('/bookings/:id', protect, participants, id, validate, getBooking);
router.patch('/bookings/:id/status', protect, participants, id, body('status').isString().bail().isIn(statuses), validate, changeStatus);
router.post('/bookings/:id/review', protect, customer, id,
  body('rating').isInt({ min: 1, max: 5 }).toInt(),
  body('comment').optional().isString().bail().trim().isLength({ max: 500 }), validate, submitReview);
router.get('/bookings/:id/otp', protect, customer, id, validate, getBookingOtp);
router.post('/bookings/:id/verify-otp', protect, provider, id,
  body('otp').isString().bail().trim().matches(/^\d{6}$/), validate, verifyBookingOtp);
router.get('/bookings/:id/messages', protect, participants, id, validate, listBookingMessages);
router.post('/bookings/:id/messages', protect, participants, id,
  body('text').isString().bail().trim().isLength({ min: 1, max: 500 }), validate, sendBookingMessage);
router.post('/assistant/query', protect, assistantLimit,
  body('query').isString().bail().trim().isLength({ min: 1, max: 300 }), validate, assistantQuery);

router.get('/wallet', protect, customer, getWallet);
router.post('/bookings/:id/pay', protect, customer, id,
  header('idempotency-key').matches(/^[A-Za-z0-9._-]{1,100}$/), validate, payBooking);
router.get('/bookings/:id/receipt', protect, participants, id, validate, getReceipt);

router.get('/notifications', protect, participants, asyncHandler(async (req, res) => {
  const filter = { recipient: req.user._id };
  const { page, limit, skip } = getPagination(req.query);
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  res.json({ success: true, data: { ...paginated(notifications, total, page, limit), unreadCount } });
}));

router.patch('/notifications/read-all', protect, participants, asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
  res.json({ success: true, data: { unreadCount: 0 } });
}));

router.patch('/notifications/:id/read', protect, participants, id, validate, asyncHandler(async (req, res) => {
  const filter = { _id: req.params.id, recipient: req.user._id };
  const notification = await Notification.findOneAndUpdate({ ...filter, readAt: null },
    { $set: { readAt: new Date() } }, { new: true }) || await Notification.findOne(filter);
  if (!notification) throw ApiError.notFound('Notification not found');
  res.json({ success: true, data: { notification } });
}));

const bookingFilters = [filterBy('status', statuses), filterBy('category', categories),
  query('area').optional().isString().bail().trim().isLength({ min: 1, max: 80 }).toLowerCase(), search];

function adminFilter(query) {
  const filter = searchFilter(query.search, ['trackingNumber', 'serviceName', 'area']);
  for (const key of ['status', 'category', 'area']) {
    if (query[key]) filter[key] = query[key];
  }
  return filter;
}

router.get('/admin/bookings', protect, admin, bookingFilters, validate, asyncHandler(async (req, res) => {
  const filter = adminFilter(req.query);
  const { page, limit, skip } = getPagination(req.query);
  const [bookings, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(await bookingViews(bookings), total, page, limit) });
}));

router.get('/admin/stats', protect, admin, bookingFilters, validate, asyncHandler(async (req, res) => {
  const groupBy = (field) => [
    { $group: { _id: '$' + field, count: { $sum: 1 } } }, { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, value: '$_id', count: 1 } },
  ];
  const [stats] = await Booking.aggregate([
    { $match: adminFilter(req.query) },
    { $facet: {
      byStatus: groupBy('status'),
      byCategory: groupBy('category'),
      byArea: groupBy('area'),
      total: [{ $count: 'count' }],
      revenue: [
        { $lookup: { from: Payment.collection.name, localField: '_id', foreignField: 'booking', as: 'payment' } },
        { $unwind: '$payment' },
        { $group: { _id: null, amount: { $sum: '$payment.amount' } } },
      ],
    } },
  ]);
  res.json({ success: true, data: {
    total: stats.total[0]?.count ?? 0,
    byStatus: stats.byStatus,
    byCategory: stats.byCategory,
    byArea: stats.byArea,
    revenue: stats.revenue[0]?.amount ?? 0,
    currency: 'PKR',
  } });
}));

router.get('/admin/reports/export', protect, admin, bookingFilters, validate, exportAdminReport);

export default router;
