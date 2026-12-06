import { Application, Booking, Message, Review, Service } from '../models/Sahulat.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { searchFilter } from '../utils/pagination.js';
import { rankServices } from '../services/smartMatch.js';
import { classifyWithGemini } from '../services/geminiIntent.js';
import {
  MAX_OTP_ATTEMPTS,
  OTP_TTL_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
} from '../services/secureStart.js';
import { getIO } from '../services/realtime.js';
import { SOCKET_EVENTS, emitToUser } from '../sockets/events.js';

async function loadProviderStats(providerIds) {
  if (!providerIds.length) return new Map();
  const [bookingStats, reviewStats] = await Promise.all([
    Booking.aggregate([
      { $match: { provider: { $in: providerIds } } },
      {
        $group: {
          _id: '$provider',
          completedCount: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
          cancelledCount: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        },
      },
    ]),
    Review.aggregate([
      { $match: { provider: { $in: providerIds } } },
      {
        $group: {
          _id: '$provider',
          avgRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const map = new Map();
  for (const b of bookingStats) {
    map.set(String(b._id), {
      completedCount: b.completedCount || 0,
      cancelledCount: b.cancelledCount || 0,
      avgRating: 0,
      reviewCount: 0,
    });
  }
  for (const r of reviewStats) {
    const key = String(r._id);
    const prev = map.get(key) || { completedCount: 0, cancelledCount: 0 };
    map.set(key, {
      ...prev,
      avgRating: Number((r.avgRating || 0).toFixed(2)),
      reviewCount: r.reviewCount || 0,
    });
  }
  return map;
}

export async function fetchRankedServices({ category, search } = {}) {
  const verified = await Application.distinct('provider', { status: 'verified' });
  const active = await User.distinct('_id', {
    _id: { $in: verified },
    isActive: true,
    role: 'provider',
  });
  const filter = {
    provider: { $in: active },
    ...searchFilter(search, ['name']),
  };
  if (category) filter.category = category;

  const services = await Service.find(filter)
    .populate('provider', 'name avatar')
    .lean();

  const statsMap = await loadProviderStats(active);
  return rankServices(
    services.map((s) => ({ ...s, providerVerified: true })),
    statsMap
  );
}

// GET /api/services/recommended
export const getRecommendedServices = asyncHandler(async (req, res) => {
  const ranked = await fetchRankedServices({
    category: req.query.category,
    search: req.query.search,
  });
  res.json({
    success: true,
    data: { items: ranked },
  });
});

// GET /api/bookings/:id/otp (Customer only)
export const getBookingOtp = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!['accepted', 'on_the_way'].includes(booking.status)) {
    throw ApiError.conflict('OTP is available only when the booking is Accepted or On the way');
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await Booking.updateOne(
    { _id: booking._id },
    {
      $set: {
        otpHash: hashOtp(booking._id, otp),
        otpExpiresAt: expiresAt,
        otpAttempts: 0,
      },
      $unset: { otpVerifiedAt: 1 },
    }
  );

  res.json({
    success: true,
    data: {
      trackingNumber: booking.trackingNumber,
      otp,
      expiresAt,
    },
  });
});

// POST /api/bookings/:id/verify-otp (Provider only)
export const verifyBookingOtp = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  const booking = await Booking.findOne({ _id: req.params.id, provider: req.user._id }).select(
    '+otpHash'
  );
  if (!booking) throw ApiError.notFound('Booking not found');
  if (!['accepted', 'on_the_way'].includes(booking.status)) {
    throw ApiError.conflict('OTP verification is only valid before starting service');
  }
  if (!booking.otpHash || !booking.otpExpiresAt) {
    throw ApiError.badRequest('Customer has not generated a SecureStart OTP yet');
  }
  if (booking.otpVerifiedAt) {
    throw ApiError.conflict('OTP has already been used');
  }
  if (booking.otpAttempts >= MAX_OTP_ATTEMPTS) {
    throw ApiError.tooManyRequests('Maximum OTP attempts exceeded. Ask customer for a new code.');
  }
  if (new Date(booking.otpExpiresAt) <= new Date()) {
    throw ApiError.badRequest('OTP has expired. Ask customer to regenerate.');
  }

  const valid = verifyOtpHash(booking._id, otp, booking.otpHash);
  if (!valid) {
    await Booking.updateOne({ _id: booking._id }, { $inc: { otpAttempts: 1 } });
    throw ApiError.badRequest('Invalid SecureStart OTP');
  }

  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, otpVerifiedAt: { $exists: false } },
    {
      $set: { otpVerifiedAt: new Date() },
      $unset: { otpHash: 1 },
    },
    { new: true }
  );

  res.json({
    success: true,
    message: 'SecureStart OTP verified',
    data: { verifiedAt: updated.otpVerifiedAt },
  });
});

async function assertBookingParticipant(bookingId, user) {
  const booking = await Booking.findById(bookingId);
  if (!booking) throw ApiError.notFound('Booking not found');
  const isParticipant =
    booking.customer.equals(user._id) ||
    booking.provider.equals(user._id) ||
    user.role === 'admin';
  if (!isParticipant) throw ApiError.forbidden('You do not have access to this conversation');
  return booking;
}

// GET /api/bookings/:id/messages
export const listBookingMessages = asyncHandler(async (req, res) => {
  const booking = await assertBookingParticipant(req.params.id, req.user);
  await Message.updateMany(
    { booking: booking._id, sender: { $ne: req.user._id }, readAt: null },
    { $set: { readAt: new Date() } }
  );
  const messages = await Message.find({ booking: booking._id })
    .populate('sender', 'name role')
    .sort({ createdAt: 1 })
    .limit(100)
    .lean();

  res.json({ success: true, data: { messages } });
});

// POST /api/bookings/:id/messages
export const sendBookingMessage = asyncHandler(async (req, res) => {
  const booking = await assertBookingParticipant(req.params.id, req.user);
  const text = String(req.body.text || '').trim();
  if (!text) throw ApiError.badRequest('Message text is required');

  const created = await Message.create({
    booking: booking._id,
    sender: req.user._id,
    senderRole: req.user.role,
    text,
  });

  const message = await Message.findById(created._id).populate('sender', 'name role').lean();
  const recipientId = req.user._id.equals(booking.customer)
    ? booking.provider
    : booking.customer;

  emitToUser(getIO(), recipientId, SOCKET_EVENTS.CHAT_MESSAGE, {
    bookingId: String(booking._id),
    trackingNumber: booking.trackingNumber,
    message,
  });

  res.status(201).json({ success: true, data: { message } });
});

const INTENT_RULES = [
  {
    category: 'home',
    keywords: ['ac', 'cooling', 'air condition', 'fridge', 'plumber', 'pipe', 'leak', 'electric', 'wire', 'fan', 'clean', 'ghar', 'bijli', 'paani', 'نل', 'اے سی', 'بجلی'],
    searchTerm: '',
  },
  {
    category: 'health',
    keywords: ['nurse', 'doctor', 'physio', 'health', 'bp', 'sugar', 'drip', 'injection', 'patient', 'tabiyat', 'bimari', 'dawai', 'علاج', 'نرس', 'ڈاکٹر'],
    searchTerm: '',
  },
];

export function classifyAssistantIntent(queryText = '') {
  const q = String(queryText).toLowerCase();
  for (const rule of INTENT_RULES) {
    if (rule.keywords.some((kw) => q.includes(kw))) {
      const matchedKeyword = rule.keywords.find((kw) => q.includes(kw)) || '';
      return { category: rule.category, matchedKeyword };
    }
  }
  return { category: null, matchedKeyword: '' };
}

// POST /api/assistant/query
export const assistantQuery = asyncHandler(async (req, res) => {
  const queryText = String(req.body.query || '').trim();
  if (!queryText) throw ApiError.badRequest('Please enter a service request');

  const fallback = classifyAssistantIntent(queryText);
  const classified = await classifyWithGemini(queryText);
  const usedGemini = classified === 'home' || classified === 'health';
  const category = usedGemini ? classified : fallback.category;
  const matchedKeyword = category === fallback.category ? fallback.matchedKeyword : '';
  const items = await fetchRankedServices({ category: category || undefined });
  const topMatches = items.slice(0, 3);
  const isHealth = category === 'health';
  const reply = topMatches.length
    ? isHealth
      ? `Sahulat Health Services mein aap ke liye ${topMatches.length} verified option(s) mile hain. (Note: Sahulat medical diagnosis nahi deta — sirf verified home-care booking karta hai.)`
      : `Aap ki request${matchedKeyword ? ` ("${matchedKeyword}")` : ''} ke mutabiq Sahulat ke best verified providers niche hain:`
    : 'Abhi koi matching verified service nahi mili. Aap Services page par browse kar sakte hain.';

  res.json({
    success: true,
    data: {
      mode: usedGemini ? 'gemini' : 'rule-based',
      detectedCategory: category || 'all',
      reply,
      recommendations: topMatches,
    },
  });
});
