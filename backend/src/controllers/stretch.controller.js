import { Availability, Booking, Review } from '../models/Sahulat.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchFilter } from '../utils/pagination.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function sanitizePublicBooking(booking) {
  return {
    trackingNumber: booking.trackingNumber,
    serviceName: booking.serviceName,
    category: booking.category,
    area: booking.area,
    status: booking.status,
    scheduledAt: booking.scheduledAt,
    history: (booking.history || []).map(({ status, at }) => ({ status, at })),
  };
}

// GET /api/bookings/track/:trackingNumber
export const trackPublicBooking = asyncHandler(async (req, res) => {
  const trackingNumber = String(req.params.trackingNumber || '').trim().toUpperCase();
  const booking = await Booking.findOne({ trackingNumber }).lean();
  if (!booking) throw ApiError.notFound('Tracking number not found');

  res.json({
    success: true,
    data: { booking: sanitizePublicBooking(booking) },
  });
});

// POST /api/bookings/:id/review
export const submitReview = asyncHandler(async (req, res) => {
  const { rating, comment = '' } = req.body;
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (booking.status !== 'completed') {
    throw ApiError.conflict('Only completed bookings can be reviewed');
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) throw ApiError.conflict('You have already reviewed this booking');

  const review = await Review.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    service: booking.service,
    rating: Number(rating),
    comment: String(comment).trim(),
  });

  res.status(201).json({ success: true, data: { review } });
});

// GET /api/services/:id/reviews
export const listServiceReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ service: req.params.id })
    .populate('customer', 'name')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const count = reviews.length;
  const averageRating = count
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(2))
    : 0;

  res.json({
    success: true,
    data: { reviews, averageRating, count },
  });
});

// GET /api/providers/availability
export const getAvailability = asyncHandler(async (req, res) => {
  const doc = await Availability.findOne({ provider: req.user._id }).lean();
  const availability = doc?.slots || {};
  res.json({ success: true, data: { availability, conflicts: [] } });
});

// PUT /api/providers/availability
export const updateAvailability = asyncHandler(async (req, res) => {
  const incoming = req.body.availability || {};
  const activeBookings = await Booking.find({
    provider: req.user._id,
    status: { $in: ['requested', 'accepted', 'on_the_way', 'in_progress'] },
  }).lean();

  const conflicts = [];
  for (const booking of activeBookings) {
    const day = DAYS[new Date(booking.scheduledAt).getUTCDay()];
    const daySlots = incoming[day] || [];
    if (daySlots.length === 0) {
      conflicts.push({
        day,
        trackingNumber: booking.trackingNumber,
        message: `Active booking ${booking.trackingNumber} is scheduled on ${day}`,
      });
    }
  }

  const doc = await Availability.findOneAndUpdate(
    { provider: req.user._id },
    { $set: { slots: incoming } },
    { upsert: true, new: true }
  );

  res.json({
    success: true,
    data: { availability: doc.slots, conflicts },
  });
});

// GET /api/admin/reports/export
export const exportAdminReport = asyncHandler(async (req, res) => {
  const filter = searchFilter(req.query.search, ['trackingNumber', 'serviceName', 'area']);
  for (const key of ['status', 'category', 'area']) {
    if (req.query[key]) filter[key] = req.query[key];
  }

  const bookings = await Booking.find(filter).sort({ createdAt: -1 }).limit(1000).lean();
  const headers = ['Tracking Number', 'Service', 'Category', 'Area', 'Status', 'Amount (PKR)', 'Scheduled At'];
  const rows = bookings.map((b) => [
    b.trackingNumber,
    b.serviceName,
    b.category,
    b.area,
    b.status,
    b.amount,
    b.scheduledAt ? new Date(b.scheduledAt).toISOString() : '',
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sahulat-bookings-report.csv"');
  res.send(csv);
});
