import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key-for-sahulat-unit-tests';
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sahulat_test';

const { transitions, statuses, categories } = await import('../src/models/Sahulat.js');
const { bookingScope } = await import('../src/controllers/booking.controller.js');
const { sanitizePublicBooking } = await import('../src/controllers/stretch.controller.js');
const { User } = await import('../src/models/User.js');
const { signToken } = await import('../src/utils/token.js');
const { SOCKET_EVENTS, userRoom } = await import('../src/sockets/events.js');
const { computeTrustScore, rankServices } = await import('../src/services/smartMatch.js');
const { generateOtp, hashOtp, verifyOtpHash } = await import('../src/services/secureStart.js');
const { classifyAssistantIntent } = await import('../src/controllers/innovations.controller.js');

describe('Sahulat Booking State Machine', () => {
  it('supports all required statuses and categories', () => {
    assert.deepEqual(statuses, [
      'requested',
      'accepted',
      'on_the_way',
      'in_progress',
      'completed',
      'cancelled',
    ]);
    assert.deepEqual(categories, ['home', 'health']);
  });

  it('enforces valid lifecycle transitions and terminal states', () => {
    assert.ok(transitions.requested.includes('accepted'));
    assert.ok(transitions.requested.includes('cancelled'));
    assert.ok(transitions.accepted.includes('on_the_way'));
    assert.ok(transitions.on_the_way.includes('in_progress'));
    assert.ok(transitions.in_progress.includes('completed'));

    assert.deepEqual(transitions.completed, []);
    assert.deepEqual(transitions.cancelled, []);
    assert.equal(transitions.requested.includes('completed'), false);
    assert.equal(transitions.in_progress.includes('cancelled'), false);
  });
});

describe('Sahulat RBAC & Ownership Scope', () => {
  it('scopes bookings strictly by role', () => {
    const id = '507f1f77bcf86cd799439011';
    assert.deepEqual(bookingScope({ _id: id, role: 'admin' }), {});
    assert.deepEqual(bookingScope({ _id: id, role: 'provider' }), { provider: id });
    assert.deepEqual(bookingScope({ _id: id, role: 'customer' }), { customer: id });
  });

  it('strips password hash from User JSON output', () => {
    const user = new User({
      name: 'Ayesha',
      email: 'ayesha@sahulat.test',
      password: 'hashedpassword123',
      role: 'customer',
    });
    const json = user.toJSON();
    assert.equal(json.password, undefined);
    assert.equal(json.email, 'ayesha@sahulat.test');
    assert.equal(json.role, 'customer');
  });
});

describe('Sahulat JWT & Public Tracking Sanitization', () => {
  it('signs JWT and rejects tampered tokens', () => {
    const token = signToken('507f1f77bcf86cd799439011');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');

    assert.throws(() => jwt.verify(`${token}tampered`, process.env.JWT_SECRET));
  });

  it('sanitizes public tracking response to exclude private fields', () => {
    const sanitized = sanitizePublicBooking({
      trackingNumber: 'SH-2026-0001',
      serviceName: 'Home AC Service',
      category: 'home',
      area: 'gulshan',
      address: 'House 123, Private Street',
      customer: '507f1f77bcf86cd799439011',
      provider: '507f1f77bcf86cd799439012',
      amount: 2500,
      status: 'accepted',
      scheduledAt: '2026-12-07T10:00:00.000Z',
      history: [{ status: 'requested', actor: '507f1f77bcf86cd799439011', at: '2026-12-06T10:00:00Z' }],
    });

    assert.equal(sanitized.trackingNumber, 'SH-2026-0001');
    assert.equal(sanitized.address, undefined);
    assert.equal(sanitized.area, undefined);
    assert.equal(sanitized.scheduledAt, undefined);
    assert.equal(sanitized.customer, undefined);
    assert.equal(sanitized.provider, undefined);
    assert.equal(sanitized.amount, undefined);
    assert.equal(sanitized.history[0].actor, undefined);
  });

  it('defines canonical Socket.IO event names and user rooms', () => {
    assert.equal(SOCKET_EVENTS.NOTIFICATION_NEW, 'notification:new');
    assert.equal(SOCKET_EVENTS.JOB_NEW, 'job:new');
    assert.equal(SOCKET_EVENTS.BOOKING_UPDATED, 'booking:updated');
    assert.equal(SOCKET_EVENTS.CHAT_MESSAGE, 'chat:message');
    assert.equal(userRoom('123'), 'user:123');
  });
});

describe('Sahulat Smart Match & Trust Score', () => {
  it('computes bounded 0-100 trust scores without unfairly penalizing new providers', () => {
    const newProvider = computeTrustScore({ verified: true, completedCount: 0, cancelledCount: 0, avgRating: 0, reviewCount: 0 });
    const veteranProvider = computeTrustScore({ verified: true, completedCount: 8, cancelledCount: 0, avgRating: 4.8, reviewCount: 12 });
    assert.ok(newProvider.trustScore >= 70 && newProvider.trustScore <= 100);
    assert.ok(veteranProvider.trustScore >= newProvider.trustScore);
    assert.ok(veteranProvider.trustScore <= 100);
  });

  it('ranks verified services deterministically with reasons', () => {
    const services = [
      { _id: 's1', name: 'AC Basic', price: 3000, provider: 'p1', providerVerified: true },
      { _id: 's2', name: 'AC Pro', price: 1500, provider: 'p2', providerVerified: true },
    ];
    const stats = new Map([
      ['p1', { completedCount: 1, cancelledCount: 1, avgRating: 3.5, reviewCount: 2 }],
      ['p2', { completedCount: 6, cancelledCount: 0, avgRating: 4.9, reviewCount: 10 }],
    ]);
    const ranked = rankServices(services, stats);
    assert.equal(ranked[0]._id, 's2');
    assert.ok(ranked[0].reasons.length > 0);
  });
});

describe('Sahulat SecureStart OTP & Bilingual Intent', () => {
  it('generates 6-digit OTP, hashes securely, and rejects wrong OTPs', () => {
    const otp = generateOtp();
    assert.match(otp, /^\d{6}$/);
    const stored = hashOtp('booking123', otp);
    assert.notEqual(stored, otp);
    assert.equal(verifyOtpHash('booking123', otp, stored), true);
    assert.equal(verifyOtpHash('booking123', '000000', stored), otp === '000000');
    assert.equal(verifyOtpHash('otherBooking', otp, stored), false);
  });

  it('classifies English and Roman Urdu service intents accurately', () => {
    assert.equal(classifyAssistantIntent('Mera AC cooling nahi kar raha').category, 'home');
    assert.equal(classifyAssistantIntent('Need a home nurse for elderly care').category, 'health');
  });
});
