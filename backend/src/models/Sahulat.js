import mongoose from 'mongoose';

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model, required: true });
const options = { timestamps: true };
export const categories = ['home', 'health'];
export const transitions = {
  requested: ['accepted', 'cancelled'],
  accepted: ['on_the_way', 'cancelled'],
  on_the_way: ['in_progress'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
};
export const statuses = Object.keys(transitions);

const documentSchema = new Schema({
  publicId: String,
  format: String,
}, { _id: false });

export const Application = mongoose.model('ProviderApplication', new Schema({
  provider: { ...ref('User'), unique: true },
  description: { type: String, required: true },
  document: { type: documentSchema, required: true, select: false },
  status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
  reason: String,
}, options));

const serviceSchema = new Schema({
  provider: ref('User'),
  name: { type: String, required: true },
  category: { type: String, enum: categories, required: true },
  price: { type: Number, min: 1, required: true },
}, options);
serviceSchema.index({ provider: 1, name: 1 }, { unique: true });
export const Service = mongoose.model('Service', serviceSchema);

const historySchema = new Schema({
  status: { type: String, enum: statuses, required: true },
  actor: ref('User'),
  at: { type: Date, required: true },
}, { _id: false });

const bookingSchema = new Schema({
  trackingNumber: { type: String, required: true, unique: true },
  customer: { ...ref('User'), index: true },
  provider: { ...ref('User'), index: true },
  service: ref('Service'),
  serviceName: { type: String, required: true },
  category: { type: String, enum: categories, required: true },
  amount: { type: Number, required: true },
  area: { type: String, required: true },
  address: { type: String, required: true },
  scheduledAt: { type: Date, required: true },
  status: { type: String, enum: statuses, required: true },
  history: { type: [historySchema], required: true },
  otpHash: { type: String, select: false },
  otpExpiresAt: Date,
  otpAttempts: { type: Number, default: 0 },
  otpVerifiedAt: Date,
}, options);
export const Booking = mongoose.model('Booking', bookingSchema);
export const Counter = mongoose.model('BookingCounter', new Schema({
  _id: String,
  value: { type: Number, default: 0 },
}));

const notificationSchema = new Schema({
  recipient: ref('User'),
  booking: ref('Booking'),
  trackingNumber: String,
  title: String,
  message: String,
  serviceName: String,
  type: { type: String, enum: ['new_job', 'booking_status'], required: true },
  status: { type: String, enum: statuses, required: true },
  readAt: { type: Date, default: null },
}, options);
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
export const Notification = mongoose.model('Notification', notificationSchema);

export const Wallet = mongoose.model('Wallet', new Schema({
  customer: { ...ref('User'), unique: true },
  balance: { type: Number, min: 0, required: true },
}, options));

const paymentSchema = new Schema({
  customer: ref('User'),
  booking: { ...ref('Booking'), unique: true },
  idempotencyKey: { type: String, required: true, select: false },
  amount: { type: Number, required: true },
  balanceAfter: { type: Number, required: true },
  currency: { type: String, default: 'PKR' },
}, options);
paymentSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
export const Payment = mongoose.model('Payment', paymentSchema);

const reviewSchema = new Schema({
  booking: { ...ref('Booking'), unique: true },
  customer: ref('User'),
  provider: { ...ref('User'), index: true },
  service: { ...ref('Service'), index: true },
  rating: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, trim: true, maxlength: 500, default: '' },
}, options);
export const Review = mongoose.model('Review', reviewSchema);

export const Availability = mongoose.model('ProviderAvailability', new Schema({
  provider: { ...ref('User'), unique: true },
  slots: {
    type: Map,
    of: [String],
    default: {},
  },
}, options));

const messageSchema = new Schema({
  booking: { ...ref('Booking'), index: true },
  sender: ref('User'),
  senderRole: { type: String, enum: ['customer', 'provider', 'admin', 'user'], required: true },
  text: { type: String, required: true, trim: true, maxlength: 500 },
  readAt: { type: Date, default: null },
}, options);
messageSchema.index({ booking: 1, createdAt: 1 });
export const Message = mongoose.model('BookingMessage', messageSchema);
