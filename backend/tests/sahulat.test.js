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
});
