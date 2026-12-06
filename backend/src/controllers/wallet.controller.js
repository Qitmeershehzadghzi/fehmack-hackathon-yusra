import { Booking, Payment, Wallet } from '../models/Sahulat.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { transact } from '../services/sahulat-transactions.js';
import { bookingScope } from './booking.controller.js';

const startingBalance = 10000;

function customerWallet(customer) {
  return Wallet.findOneAndUpdate({ customer }, { $setOnInsert: { balance: startingBalance } },
    { upsert: true, new: true });
}

function receipt(booking, payment) {
  return {
    paymentId: payment._id,
    bookingId: booking._id,
    trackingNumber: booking.trackingNumber,
    serviceName: booking.serviceName,
    category: booking.category,
    area: booking.area,
    scheduledAt: booking.scheduledAt,
    amount: payment.amount,
    currency: payment.currency,
    paidAt: payment.createdAt,
  };
}

export const getWallet = asyncHandler(async (req, res) => {
  const [wallet, transactions] = await Promise.all([
    customerWallet(req.user._id),
    Payment.find({ customer: req.user._id }).select('booking amount currency createdAt')
      .populate('booking', 'trackingNumber').sort({ createdAt: -1 }).limit(25).lean(),
  ]);
  res.json({ success: true, data: { balance: wallet.balance,
    currency: 'PKR',
    transactions: transactions.map(({ booking, ...payment }) => ({
      ...payment, bookingId: booking?._id, trackingNumber: booking?.trackingNumber, status: 'paid',
    })), } });
});

export const payBooking = asyncHandler(async (req, res) => {
  const customer = req.user._id;
  const bookingId = req.params.id;
  const idempotencyKey = req.get('Idempotency-Key');
  const booking = await Booking.findOne({ _id: bookingId, customer });
  if (!booking) throw ApiError.notFound('Booking not found');
  await customerWallet(customer);

  const lookup = async (session = null) => {
    const keyed = await Payment.findOne({ customer, idempotencyKey }).session(session);
    if (keyed && !keyed.booking.equals(bookingId)) {
      throw ApiError.conflict('Idempotency key already used for another booking');
    }
    return keyed || Payment.findOne({ booking: bookingId, customer }).session(session);
  };

  let payment;
  let replayed = false;
  try {
    ({ payment, replayed } = await transact(async (session) => {
      const prior = await lookup(session);
      if (prior) return { payment: prior, replayed: true };

      const current = await Booking.findOne({ _id: bookingId, customer, status: 'completed' }).session(session);
      if (!current) throw ApiError.conflict('Only completed bookings can be paid');
      const wallet = await Wallet.findOneAndUpdate({ customer, balance: { $gte: current.amount } },
        { $inc: { balance: -current.amount } }, { session, new: true });
      if (!wallet) throw ApiError.conflict('Insufficient Sahulat Wallet balance');

      const [payment] = await Payment.create([{
        customer, booking: bookingId, idempotencyKey, amount: current.amount, balanceAfter: wallet.balance,
      }], { session });
      return { payment, replayed: false };
    }));
  } catch (error) {
    if (error.code !== 11000) throw error;
    payment = await lookup();
    if (!payment) throw error;
    replayed = true;
  }

  res.status(replayed ? 200 : 201).json({
    success: true,
    data: { receipt: receipt(booking, payment), balanceAfter: payment.balanceAfter, replayed },
  });
});

export const getReceipt = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, ...bookingScope(req.user) });
  if (!booking) throw ApiError.notFound('Booking not found');
  const payment = await Payment.findOne({ booking: booking._id });
  if (!payment) throw ApiError.notFound('Receipt not found');
  res.json({ success: true, data: { receipt: receipt(booking, payment) } });
});
