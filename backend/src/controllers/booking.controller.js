import { Booking, Counter, Service, Application, Notification, Payment, transitions } from '../models/Sahulat.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getPagination, paginated } from '../utils/pagination.js';
import { transact } from '../services/sahulat-transactions.js';
import { publishNotification } from '../services/realtime.js';

export function bookingScope(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'provider') return { provider: user._id };
  return { customer: user._id };
}

async function addNotification(booking, recipient, type, session) {
  const [notification] = await Notification.create([{
    recipient,
    type,
    booking: booking._id,
    trackingNumber: booking.trackingNumber,
    title: type === 'new_job' ? 'New service request' : 'Booking status updated',
    message: booking.serviceName + ' · ' + booking.trackingNumber,
    serviceName: booking.serviceName,
    status: booking.status,
  }], { session });
  return notification;
}

export const createBooking = asyncHandler(async (req, res) => {
  const { serviceId, area, address, scheduledAt } = req.body;
  const now = new Date();
  if (new Date(scheduledAt) <= now) throw ApiError.badRequest('Choose a future appointment time');
  const year = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Karachi' }).format(now);

  // Allocate before the transaction so simultaneous first bookings can share the same counter.
  const counter = await Counter.findOneAndUpdate({ _id: year }, { $inc: { value: 1 } }, {
    upsert: true, new: true, setDefaultsOnInsert: false,
  });
  const trackingNumber = 'SH-' + year + '-' + String(counter.value).padStart(4, '0');

  const { booking, notification } = await transact(async (session) => {
    const service = await Service.findById(serviceId).session(session);
    if (!service) throw ApiError.notFound('Service not found');
    const provider = await User.exists({ _id: service.provider, role: 'provider', isActive: true }).session(session);
    const verified = await Application.exists({ provider: service.provider, status: 'verified' }).session(session);
    if (!provider || !verified) throw ApiError.conflict('Provider is unavailable');

    const [booking] = await Booking.create([{
      trackingNumber,
      customer: req.user._id,
      provider: service.provider,
      service: service._id,
      serviceName: service.name,
      category: service.category,
      amount: service.price,
      area,
      address,
      scheduledAt,
      status: 'requested',
      history: [{ status: 'requested', actor: req.user._id, at: now }],
    }], { session });
    const notification = await addNotification(booking, booking.provider, 'new_job', session);
    return { booking, notification };
  });

  publishNotification(notification);
  res.status(201).json({ success: true, data: { booking } });
});

export async function bookingViews(bookings) {
  const payments = await Payment.find({ booking: { $in: bookings.map(({ _id }) => _id) } }).select('booking').lean();
  const paid = new Set(payments.map(({ booking }) => String(booking)));
  return bookings.map((booking) => ({ ...booking.toObject(), isPaid: paid.has(String(booking._id)) }));
}

export const listBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = bookingScope(req.user);
  if (req.query.status) filter.status = req.query.status;
  const [bookings, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data: paginated(await bookingViews(bookings), total, page, limit) });
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, ...bookingScope(req.user) });
  if (!booking) throw ApiError.notFound('Booking not found');
  res.json({ success: true, data: { booking } });
});

export const changeStatus = asyncHandler(async (req, res) => {
  const status = req.body.status;
  if (req.user.role !== 'provider' && status !== 'cancelled') {
    throw ApiError.forbidden('Only the assigned provider can progress a booking');
  }

  const { booking, notification } = await transact(async (session) => {
    const filter = { _id: req.params.id, ...bookingScope(req.user) };
    const current = await Booking.findOne(filter).session(session);
    if (!current) throw ApiError.notFound('Booking not found');
    if (current.status === status) return { booking: current };
    if (!transitions[current.status].includes(status)) {
      throw ApiError.conflict('This status change is not allowed');
    }

    const booking = await Booking.findOneAndUpdate({ ...filter, status: current.status }, {
      $set: { status },
      $push: { history: { status, actor: req.user._id, at: new Date() } },
    }, { new: true, session });
    const recipient = req.user._id.equals(booking.customer) ? booking.provider : booking.customer;
    const notification = await addNotification(booking, recipient, 'booking_status', session);
    return { booking, notification };
  });

  if (notification) publishNotification(notification);
  res.json({ success: true, data: { booking } });
});
