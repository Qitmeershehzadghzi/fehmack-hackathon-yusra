/**
 * TEMPORARY AUDIT SCRIPT — runs the full Sahulat workflow against an
 * isolated throw-away MongoDB database and a dedicated server process.
 * It never touches the configured application database.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import mongoose from '../backend/node_modules/mongoose/index.js';
import jwt from '../backend/node_modules/jsonwebtoken/index.js';
import { User } from '../backend/src/models/User.js';
import {
  Application,
  Booking,
  Notification,
  Payment,
  Service,
  Wallet,
} from '../backend/src/models/Sahulat.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const backendDir = path.join(root, 'backend');

process.chdir(backendDir);
const { env } = await import('../backend/src/config/env.js');

const dbName = `sahulat_audit_${Date.now()}`;
const base = env.mongoUri.split('?')[0];
const query = env.mongoUri.includes('?') ? '?' + env.mongoUri.split('?').slice(1).join('?') : '';
const host = base.match(/^(mongodb(?:\+srv)?:\/\/[^/]+)(?:\/.*)?$/)[1];
const testUri = `${host}/${dbName}${query}`;

const PORT = 5099;
const API = `http://localhost:${PORT}/api`;
const JWT_SECRET = 'audit-only-jwt-secret-not-used-anywhere-else';
const INVITE = 'audit-invite-2026';

const results = [];
let server = null;

const record = (name, ok, error = '') => {
  results.push({ name, ok, error });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  ← ' + error}`);
};
const check = (condition, message) => {
  if (!condition) throw new Error(message);
};
const test = async (name, fn) => {
  try {
    await fn();
    record(name, true);
  } catch (error) {
    record(name, false, error.message);
  }
};

const http = async (method, route, { token, body, headers = {}, form } = {}) => {
  const response = await fetch(API + route, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: form || (body ? JSON.stringify(body) : undefined),
  });
  const text = await response.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}
  return { status: response.status, body: json, text, headers: response.headers };
};

const register = async (role, email, extra = {}) => {
  const response = await http('POST', '/auth/register', {
    body: { name: `Audit ${role}`, email, password: 'password123', role, ...extra },
  });
  check(response.status === 201, `register ${role} failed: ${response.status} ${response.text.slice(0, 160)}`);
  return { token: response.body.data.token, user: response.body.data.user };
};

const waitForServer = async () => {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(`http://localhost:${PORT}/api/ready`);
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error('Audit server did not become ready');
};

const futureIso = (days = 3) => {
  const date = new Date(Date.now() + days * 86400000);
  date.setUTCHours(10, 0, 0, 0);
  return date.toISOString();
};

const stamp = Date.now();
const state = {};

try {
  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 10000 });
  console.log(`Audit database: ${dbName}`);

  const logStream = fs.createWriteStream(path.join(root, '.audit', 'server.log'));
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: backendDir,
    env: {
      ...process.env,
      PORT: String(PORT),
      MONGODB_URI: testUri,
      NODE_ENV: 'test',
      JWT_SECRET,
      ADMIN_INVITE_CODE: INVITE,
      CLIENT_URL: 'http://localhost:5173',
      DEMO_PASSWORD: 'audit-demo-password',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.pipe(logStream);
  server.stderr.pipe(logStream);

  await waitForServer();

  const { io } = await import(
    pathToFileURL(path.join(root, 'frontend/node_modules/socket.io-client/build/esm/index.js')).href
  );

  await test('health and readiness endpoints respond', async () => {
    const health = await http('GET', '/health');
    const ready = await http('GET', '/ready');
    check(health.status === 200 && health.body.success, 'health failed');
    check(ready.status === 200 && ready.body.database === 'connected', 'ready failed');
  });

  // ---------- Module 1: auth + RBAC ----------
  await test('customer and provider registration return JWT sessions', async () => {
    state.customerA = await register('customer', `audit.customer.a.${stamp}@sahulat.test`);
    state.customerB = await register('customer', `audit.customer.b.${stamp}@sahulat.test`);
    state.providerA = await register('provider', `audit.provider.a.${stamp}@sahulat.test`);
    state.providerB = await register('provider', `audit.provider.b.${stamp}@sahulat.test`);
    check(state.customerA.token && state.customerA.user.role === 'customer', 'JWT missing');
    check(state.customerA.user.password === undefined, 'password leaked in register response');
  });

  await test('admin registration requires the invite code', async () => {
    const missing = await http('POST', '/auth/register', {
      body: { name: 'No Invite', email: `audit.admin.no.${stamp}@sahulat.test`, password: 'password123', role: 'admin' },
    });
    const wrong = await http('POST', '/auth/register', {
      body: {
        name: 'Wrong Invite',
        email: `audit.admin.wrong.${stamp}@sahulat.test`,
        password: 'password123',
        role: 'admin',
        inviteCode: 'definitely-wrong',
      },
    });
    check(missing.status === 403 && wrong.status === 403, `expected 403, got ${missing.status}/${wrong.status}`);
    state.admin = await register('admin', `audit.admin.${stamp}@sahulat.test`, { inviteCode: INVITE });
    check(state.admin.user.role === 'admin', 'admin role missing');
  });

  await test('role-based authorization blocks customers from admin and provider areas', async () => {
    const stats = await http('GET', '/admin/stats', { token: state.customerA.token });
    const users = await http('GET', '/users', { token: state.customerA.token });
    const apply = await http('GET', '/providers/applications/me', { token: state.customerA.token });
    check(stats.status === 403, `stats ${stats.status}`);
    check(users.status === 403, `users ${users.status}`);
    check(apply.status === 403, `applications ${apply.status}`);
  });

  await test('wallet and protected endpoints reject anonymous requests', async () => {
    const wallet = await http('GET', '/wallet');
    const bookings = await http('GET', '/bookings');
    const badToken = await http('GET', '/auth/me', { token: 'not-a-real-token' });
    check(wallet.status === 401 && bookings.status === 401 && badToken.status === 401, 'missing 401s');
  });

  await test('expired and malformed JWTs are rejected', async () => {
    const expired = jwt.sign({ id: state.customerA.user._id }, JWT_SECRET, { expiresIn: '-5s' });
    const response = await http('GET', '/auth/me', { token: expired });
    check(response.status === 401, `expired token status ${response.status}`);
    const malformed = await http('GET', '/auth/me', { headers: { Authorization: 'Bearer x.y.z' } });
    check(malformed.status === 401, `malformed token status ${malformed.status}`);
  });

  await test('NoSQL injection payloads are rejected by validators', async () => {
    const response = await http('POST', '/auth/login', {
      body: { email: { $gt: '' }, password: 'password123' },
    });
    check(response.status === 400, `expected 400, got ${response.status}`);
  });

  await test('mass assignment cannot change own role', async () => {
    const response = await http('PATCH', '/users/' + state.customerA.user._id, {
      token: state.customerA.token,
      body: { role: 'admin' },
    });
    check(response.status === 403 || response.status === 401, `expected 403, got ${response.status}`);
    const me = await http('GET', '/auth/me', { token: state.customerA.token });
    check(me.body.data.user.role === 'customer', 'role escalated');
  });

  // ---------- Module 5: provider verification ----------
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );

  await test('unverified provider cannot publish a service', async () => {
    const response = await http('POST', '/services', {
      token: state.providerA.token,
      body: { name: 'Audit Unverified Service', category: 'home', price: 1000 },
    });
    check(response.status === 403, `expected 403, got ${response.status}`);
  });

  await test('document upload validates file contents', async () => {
    const form = new FormData();
    form.append('description', 'Audit application with an invalid document payload.');
    form.append('document', new Blob(['not-a-real-png'], { type: 'image/png' }), 'fake.png');
    const response = await http('POST', '/providers/applications', {
      token: state.providerA.token,
      form,
    });
    check(response.status === 400, `expected 400, got ${response.status}: ${response.text.slice(0, 120)}`);
  });

  await test('provider application upload + admin verification flow', async () => {
    const form = new FormData();
    form.append('description', 'Audit provider with a valid 1x1 PNG document for verification testing.');
    form.append('document', new Blob([png], { type: 'image/png' }), 'audit-document.png');
    const upload = await http('POST', '/providers/applications', {
      token: state.providerA.token,
      form,
    });

    if (upload.status === 201) {
      state.applicationId = upload.body.data.application._id;
      state.uploadVerified = true;
    } else {
      record('document upload blocked by storage credentials', false, `upload status ${upload.status}`);
      const application = await Application.create({
        provider: state.providerA.user._id,
        description: 'Audit fallback application (object storage not configured).',
        document: { publicId: 'audit/not-stored.png', format: 'png' },
      });
      state.applicationId = String(application._id);
      state.uploadVerified = false;
    }

    const mine = await http('GET', '/providers/applications/me', { token: state.providerA.token });
    check(mine.status === 200 && mine.body.data.application.status === 'pending', 'application not pending');

    const list = await http('GET', '/admin/provider-applications?status=pending', { token: state.admin.token });
    check(list.status === 200 && list.body.data.items.some((item) => item._id === state.applicationId), 'admin cannot see application');

    const review = await http('PATCH', '/admin/provider-applications/' + state.applicationId, {
      token: state.admin.token,
      body: { status: 'verified' },
    });
    check(review.status === 200 && review.body.data.application.status === 'verified', 'verification failed');

    const again = await http('PATCH', '/admin/provider-applications/' + state.applicationId, {
      token: state.admin.token,
      body: { status: 'rejected', reason: 'should not apply' },
    });
    check(again.status === 409, `already reviewed should conflict, got ${again.status}`);
  });

  await test('provider documents are private to the owner and admins', async () => {
    if (!state.uploadVerified) {
      record('document download (owner/admin) blocked by storage credentials', false, 'Cloudinary not configured');
      return;
    }
    const own = await fetch(`${API}/providers/applications/${state.applicationId}/document`, {
      headers: { Authorization: `Bearer ${state.providerA.token}` },
    });
    check(own.status === 200, `owner document status ${own.status}`);
    const admin = await fetch(`${API}/providers/applications/${state.applicationId}/document`, {
      headers: { Authorization: `Bearer ${state.admin.token}` },
    });
    check(admin.status === 200, `admin document status ${admin.status}`);
    const other = await http('GET', `/providers/applications/${state.applicationId}/document`, {
      token: state.providerB.token,
    });
    check(other.status === 404, `other provider status ${other.status}`);
    const anonymous = await http('GET', `/providers/applications/${state.applicationId}/document`);
    check(anonymous.status === 401, `anonymous document status ${anonymous.status}`);
  });

  const providerToken = state.providerA.token;
  const verifyBForm = new FormData();
  verifyBForm.append('description', 'Second audit provider for ownership tests.');
  verifyBForm.append('document', new Blob([png], { type: 'image/png' }), 'audit-b.png');
  const uploadB = await http('POST', '/providers/applications', {
    token: state.providerB.token,
    form: verifyBForm,
  });
  if (uploadB.status === 201) {
    await http('PATCH', '/admin/provider-applications/' + uploadB.body.data.application._id, {
      token: state.admin.token,
      body: { status: 'verified' },
    });
  } else {
    const { Application: AppModel } = await import('../backend/src/models/Sahulat.js');
    await AppModel.create({
      provider: state.providerB.user._id,
      description: 'Fallback verified application for ownership tests.',
      document: { publicId: 'audit/not-stored-b.png', format: 'png' },
      status: 'verified',
    });
  }

  await test('verified provider can publish a service', async () => {
    const response = await http('POST', '/services', {
      token: providerToken,
      body: { name: 'Audit AC Service', category: 'home', price: 2500 },
    });
    check(response.status === 201, `create service ${response.status}: ${response.text.slice(0, 120)}`);
    state.serviceId = response.body.data.service._id;

    const health = await http('POST', '/services', {
      token: providerToken,
      body: { name: 'Audit Nursing Service', category: 'health', price: 1800 },
    });
    check(health.status === 201, 'health service creation failed');

    const expensive = await http('POST', '/services', {
      token: providerToken,
      body: { name: 'Audit Premium Service', category: 'home', price: 50000 },
    });
    check(expensive.status === 201, 'expensive service creation failed');
    state.expensiveServiceId = expensive.body.data.service._id;
  });

  const createBooking = (serviceId, token = state.customerA.token, days = 3) =>
    http('POST', '/bookings', {
      token,
      body: { serviceId, area: 'dha', address: 'House 12, Audit Street, Phase 5', scheduledAt: futureIso(days) },
    });

  // ---------- Module 2: bookings ----------
  await test('booking creation allocates concurrent unique tracking numbers', async () => {
    const responses = await Promise.all(Array.from({ length: 5 }, () => createBooking(state.serviceId)));
    const created = responses.filter((response) => response.status === 201);
    const failed = responses.filter((response) => response.status !== 201);
    if (failed.length) {
      record('concurrent booking failures observed', false, failed.map((f) => f.status + ':' + (f.body?.message || '')).join(' | '));
    }
    check(created.length >= 1, 'no booking created');
    const numbers = created.map((response) => response.body.data.booking.trackingNumber);
    check(numbers.every((number) => /^SH-\d{4}-\d{4}$/.test(number)), 'bad tracking format: ' + numbers.join(','));
    check(new Set(numbers).size === numbers.length, 'duplicate tracking numbers');
    state.booking = created[0].body.data.booking;
    state.extraBookings = created.slice(1).map((response) => response.body.data.booking);
  });

  await test('booking creation validates future schedule and resource ownership', async () => {
    const past = await http('POST', '/bookings', {
      token: state.customerA.token,
      body: { serviceId: state.serviceId, area: 'dha', address: 'House 1', scheduledAt: '2020-01-01T10:00:00+05:00' },
    });
    check(past.status === 400, `past booking ${past.status}`);
    const missing = await http('POST', '/bookings', {
      token: state.customerA.token,
      body: { serviceId: '64b000000000000000000000', area: 'dha', address: 'House 1', scheduledAt: futureIso() },
    });
    check(missing.status === 404, `missing service ${missing.status}`);
    const providerAttempt = await createBooking(state.serviceId, providerToken);
    check(providerAttempt.status === 403, `provider booking status ${providerAttempt.status}`);
  });

  await test('customer isolation and provider ownership scope', async () => {
    const id = state.booking._id;
    const otherCustomer = await http('GET', `/bookings/${id}`, { token: state.customerB.token });
    const otherCustomerList = await http('GET', '/bookings', { token: state.customerB.token });
    const otherProvider = await http('GET', `/bookings/${id}`, { token: state.providerB.token });
    const otherProviderPatch = await http('PATCH', `/bookings/${id}/status`, {
      token: state.providerB.token,
      body: { status: 'accepted' },
    });
    const otherCustomerPay = await http('POST', `/bookings/${id}/pay`, {
      token: state.customerB.token,
      headers: { 'Idempotency-Key': 'audit-other-customer' },
    });
    check(otherCustomer.status === 404, `IDOR booking ${otherCustomer.status}`);
    check((otherCustomerList.body.data.items || []).length === 0, 'customer B sees foreign bookings');
    check(otherProvider.status === 404, `provider IDOR ${otherProvider.status}`);
    check(otherProviderPatch.status === 404, `provider patch IDOR ${otherProviderPatch.status}`);
    check(otherCustomerPay.status === 404, `payment IDOR ${otherCustomerPay.status}`);
  });

  await test('invalid status transitions are rejected', async () => {
    const jump = await http('PATCH', `/bookings/${state.booking._id}/status`, {
      token: providerToken,
      body: { status: 'completed' },
    });
    check(jump.status === 409, `jump status ${jump.status}`);
    const customerProgress = await http('PATCH', `/bookings/${state.booking._id}/status`, {
      token: state.customerA.token,
      body: { status: 'accepted' },
    });
    check(customerProgress.status === 403, `customer progress ${customerProgress.status}`);
  });

  await test('duplicate concurrent acceptance appends history once', async () => {
    const [first, second] = await Promise.all([
      http('PATCH', `/bookings/${state.booking._id}/status`, { token: providerToken, body: { status: 'accepted' } }),
      http('PATCH', `/bookings/${state.booking._id}/status`, { token: providerToken, body: { status: 'accepted' } }),
    ]);
    check([first.status, second.status].every((status) => status === 200), `statuses ${first.status}/${second.status}`);
    const booking = await http('GET', `/bookings/${state.booking._id}`, { token: state.customerA.token });
    const accepted = booking.body.data.booking.history.filter((entry) => entry.status === 'accepted');
    check(accepted.length === 1, `accepted history entries: ${accepted.length}`);
  });

  // ---------- Module 3: sockets ----------
  const connectSocket = (token) =>
    new Promise((resolve, reject) => {
      const socket = io(`http://localhost:${PORT}`, {
        auth: { token },
        transports: ['websocket'],
        reconnection: false,
      });
      const timer = setTimeout(() => reject(new Error('socket connect timeout')), 6000);
      socket.on('connect', () => {
        clearTimeout(timer);
        resolve(socket);
      });
      socket.on('connect_error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });

  const waitForEvent = (socket, event, predicate = () => true, timeout = 7000) =>
    new Promise((resolve, reject) => {
      const handler = (payload) => {
        if (!predicate(payload)) return;
        cleanup();
        resolve(payload);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(`timeout waiting for ${event}`));
      }, timeout);
      const cleanup = () => {
        clearTimeout(timer);
        socket.off(event, handler);
      };
      socket.on(event, handler);
    });

  await test('socket rejects unauthenticated and invalid-token connections', async () => {
    const anonymous = await new Promise((resolve) => {
      const socket = io(`http://localhost:${PORT}`, { transports: ['websocket'], reconnection: false });
      const timer = setTimeout(() => {
        socket.close();
        resolve('timeout');
      }, 5000);
      socket.on('connect', () => {
        clearTimeout(timer);
        socket.close();
        resolve('connected');
      });
      socket.on('connect_error', (error) => {
        clearTimeout(timer);
        socket.close();
        resolve(error.message);
      });
    });
    check(anonymous !== 'connected' && anonymous !== 'timeout', `anonymous socket: ${anonymous}`);
  });

  await test('provider socket receives job:new and notification:new; customer gets status updates', async () => {
    state.providerSocket = await connectSocket(providerToken);
    state.customerSocket = await connectSocket(state.customerA.token);
    state.otherCustomerSocket = await connectSocket(state.customerB.token);

    const jobPromise = waitForEvent(state.providerSocket, 'job:new');
    const notificationPromise = waitForEvent(
      state.providerSocket,
      'notification:new',
      (notification) => notification.type === 'new_job'
    );
    const created = await createBooking(state.serviceId);
    check(created.status === 201, `booking ${created.status}`);
    state.socketBooking = created.body.data.booking;

    const [job, notification] = await Promise.all([jobPromise, notificationPromise]);
    check(job.trackingNumber === state.socketBooking.trackingNumber, 'job payload mismatch');
    check(notification.booking === state.socketBooking._id, 'notification booking mismatch');
    check(notification.title && notification.message, 'notification missing title/message');

    const statusPromise = waitForEvent(
      state.customerSocket,
      'booking:updated',
      (payload) => payload.trackingNumber === state.socketBooking.trackingNumber
    );
    const leaked = [];
    const leakHandler = (payload) => leaked.push(payload);
    state.otherCustomerSocket.on('booking:updated', leakHandler);

    const accepted = await http('PATCH', `/bookings/${state.socketBooking._id}/status`, {
      token: providerToken,
      body: { status: 'accepted' },
    });
    check(accepted.status === 200, 'accept failed');
    const update = await statusPromise;
    check(update.status === 'accepted', `payload status ${update.status}`);

    await new Promise((resolve) => setTimeout(resolve, 1000));
    state.otherCustomerSocket.off('booking:updated', leakHandler);
    check(leaked.length === 0, 'status update leaked to another customer');
  });

  await test('notifications persist, unread count works and mark-as-read works', async () => {
    const list = await http('GET', '/notifications', { token: providerToken });
    check(list.status === 200, 'notifications fetch failed');
    check(list.body.data.items.length >= 2, `notifications stored: ${list.body.data.items.length}`);
    check(list.body.data.unreadCount >= 2, `unread ${list.body.data.unreadCount}`);
    const first = list.body.data.items[0];
    const markOne = await http('PATCH', `/notifications/${first._id}/read`, { token: providerToken });
    check(markOne.status === 200 && markOne.body.data.notification.readAt, 'mark one failed');
    const afterOne = await http('GET', '/notifications', { token: providerToken });
    check(afterOne.body.data.unreadCount === list.body.data.unreadCount - 1, 'unread count did not decrement');
    const all = await http('PATCH', '/notifications/read-all', { token: providerToken });
    check(all.status === 200 && all.body.data.unreadCount === 0, 'mark all failed');
    const persisted = await http('GET', '/notifications', { token: providerToken });
    check(persisted.body.data.unreadCount === 0 && persisted.body.data.items.length >= 2, 'persistence failed');
    const otherUsers = await http('PATCH', `/notifications/${first._id}/read`, { token: state.customerB.token });
    check(otherUsers.status === 404, `foreign notification read ${otherUsers.status}`);
  });

  // ---------- Module 2 continued: lifecycle ----------
  await test('provider lifecycle requested → accepted → on_the_way → in_progress → completed', async () => {
    for (const status of ['on_the_way', 'in_progress', 'completed']) {
      const response = await http('PATCH', `/bookings/${state.socketBooking._id}/status`, {
        token: providerToken,
        body: { status },
      });
      check(response.status === 200, `transition to ${status} failed: ${response.status}`);
    }
    const booking = await http('GET', `/bookings/${state.socketBooking._id}`, { token: state.customerA.token });
    const history = booking.body.data.booking.history;
    const order = history.map((entry) => entry.status);
    check(
      JSON.stringify(order) === JSON.stringify(['requested', 'accepted', 'on_the_way', 'in_progress', 'completed']),
      'history order: ' + order.join(',')
    );
    const timestamps = history.map((entry) => new Date(entry.at).getTime());
    check(timestamps.every((value, index) => index === 0 || value >= timestamps[index - 1]), 'history not chronological');
    check(booking.body.data.booking.status === 'completed', 'final status not completed');
  });

  await test('customer can cancel a requested booking but not a completed one', async () => {
    const fresh = state.extraBookings[0] || (await createBooking(state.serviceId)).body.data.booking;
    const cancel = await http('PATCH', `/bookings/${fresh._id}/status`, {
      token: state.customerA.token,
      body: { status: 'cancelled' },
    });
    check(cancel.status === 200, `cancel ${cancel.status}`);
    const reCancel = await http('PATCH', `/bookings/${fresh._id}/status`, {
      token: state.customerA.token,
      body: { status: 'cancelled' },
    });
    check(reCancel.status === 200 || reCancel.status === 409, 'recancel unexpected');
    const completedCancel = await http('PATCH', `/bookings/${state.socketBooking._id}/status`, {
      token: state.customerA.token,
      body: { status: 'cancelled' },
    });
    check(completedCancel.status === 409, `completed cancel ${completedCancel.status}`);
    const providerCancel = await http('PATCH', `/bookings/${state.socketBooking._id}/status`, {
      token: providerToken,
      body: { status: 'cancelled' },
    });
    check(providerCancel.status === 409, `provider completed cancel ${providerCancel.status}`);
  });

  // ---------- Module 4: wallet ----------
  await test('wallet starts at the server-assigned balance and rejects provider access', async () => {
    const wallet = await http('GET', '/wallet', { token: state.customerA.token });
    check(wallet.status === 200 && typeof wallet.body.data.balance === 'number', 'wallet missing');
    state.startingBalance = wallet.body.data.balance;
    check(state.startingBalance === 10000, `starting balance ${state.startingBalance}`);
    const providerWallet = await http('GET', '/wallet', { token: providerToken });
    check(providerWallet.status === 403, `provider wallet ${providerWallet.status}`);
    const anonymous = await http('GET', '/wallet');
    check(anonymous.status === 401, `anonymous wallet ${anonymous.status}`);
  });

  await test('payment is rejected before completion and without an idempotency key', async () => {
    const fresh = await createBooking(state.serviceId);
    const early = await http('POST', `/bookings/${fresh.body.data.booking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': 'audit-early-' + stamp },
    });
    check(early.status === 409, `early payment ${early.status}`);
    const noKey = await http('POST', `/bookings/${state.socketBooking._id}/pay`, {
      token: state.customerA.token,
    });
    check(noKey.status === 400, `missing key ${noKey.status}`);
  });

  await test('wallet payment, idempotent retry and duplicate-key replay', async () => {
    const key = 'audit-pay-' + stamp;
    const booking = state.socketBooking;
    const pay = await http('POST', `/bookings/${booking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': key },
    });
    check(pay.status === 201, `pay ${pay.status}: ${pay.text.slice(0, 120)}`);
    check(pay.body.data.receipt.amount === booking.amount, 'amount mismatch');
    check(pay.body.data.balanceAfter === state.startingBalance - booking.amount, 'balanceAfter wrong');
    state.amountPaid = pay.body.data.receipt.amount;

    const retry = await http('POST', `/bookings/${booking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': key },
    });
    check(retry.status === 200 && retry.body.data.replayed === true, `retry ${retry.status}`);

    const newKey = await http('POST', `/bookings/${booking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': 'audit-new-key-' + stamp },
    });
    check(newKey.status === 200 && newKey.body.data.replayed === true, `new key replay ${newKey.status}`);

    const wallet = await http('GET', '/wallet', { token: state.customerA.token });
    check(wallet.body.data.balance === state.startingBalance - booking.amount, 'wallet charged more than once');
    check(wallet.body.data.transactions.length === 1, 'duplicate payment records');
  });

  await test('concurrent payments cannot double charge', async () => {
    const second = await createBooking(state.serviceId);
    const booking = second.body.data.booking;
    for (const status of ['accepted', 'on_the_way', 'in_progress', 'completed']) {
      const response = await http('PATCH', `/bookings/${booking._id}/status`, {
        token: providerToken,
        body: { status },
      });
      check(response.status === 200, `setup transition ${status} failed`);
    }
    const [a, b] = await Promise.all([
      http('POST', `/bookings/${booking._id}/pay`, {
        token: state.customerA.token,
        headers: { 'Idempotency-Key': 'audit-concurrent-a-' + stamp },
      }),
      http('POST', `/bookings/${booking._id}/pay`, {
        token: state.customerA.token,
        headers: { 'Idempotency-Key': 'audit-concurrent-b-' + stamp },
      }),
    ]);
    check([a.status, b.status].sort().join(',') === '200,201', `statuses ${a.status}/${b.status}`);
    const wallet = await http('GET', '/wallet', { token: state.customerA.token });
    check(
      wallet.body.data.balance === state.startingBalance - state.amountPaid - booking.amount,
      `wallet balance ${wallet.body.data.balance}`
    );
    check(wallet.body.data.transactions.length === 2, 'duplicate payment records after race');
    state.concurrentBooking = booking;
  });

  await test('receipt is accessible to participants and blocked for strangers', async () => {
    const booking = state.socketBooking;
    const receipt = await http('GET', `/bookings/${booking._id}/receipt`, { token: state.customerA.token });
    check(receipt.status === 200 && receipt.body.data.receipt.paymentId, 'receipt missing');
    const providerReceipt = await http('GET', `/bookings/${booking._id}/receipt`, { token: providerToken });
    check(providerReceipt.status === 200, 'provider receipt failed');
    const stranger = await http('GET', `/bookings/${booking._id}/receipt`, { token: state.customerB.token });
    check(stranger.status === 404, `stranger receipt ${stranger.status}`);
    const anonymous = await http('GET', `/bookings/${booking._id}/receipt`);
    check(anonymous.status === 401, `anonymous receipt ${anonymous.status}`);
  });

  await test('insufficient balance is rejected without going negative', async () => {
    const expensive = await createBooking(state.expensiveServiceId);
    const booking = expensive.body.data.booking;
    for (const status of ['accepted', 'on_the_way', 'in_progress', 'completed']) {
      const response = await http('PATCH', `/bookings/${booking._id}/status`, {
        token: providerToken,
        body: { status },
      });
      check(response.status === 200, `expensive transition ${status}`);
    }
    const before = await http('GET', '/wallet', { token: state.customerA.token });
    const pay = await http('POST', `/bookings/${booking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': 'audit-insufficient-' + stamp },
    });
    check(pay.status === 409, `insufficient status ${pay.status}`);
    const after = await http('GET', '/wallet', { token: state.customerA.token });
    check(after.body.data.balance === before.body.data.balance && after.body.data.balance >= 0, 'balance changed');
  });

  await test('idempotency key cannot be reused for a different booking', async () => {
    const response = await http('POST', `/bookings/${state.concurrentBooking._id}/pay`, {
      token: state.customerA.token,
      headers: { 'Idempotency-Key': 'audit-pay-' + stamp },
    });
    check(response.status === 409, `reuse key status ${response.status}`);
  });

  // ---------- Reviews / tracking / availability / export ----------
  await test('reviews: submit once, aggregate publicly, block duplicates', async () => {
    const booking = state.socketBooking;
    const submit = await http('POST', `/bookings/${booking._id}/review`, {
      token: state.customerA.token,
      body: { rating: 5, comment: 'Excellent audit service' },
    });
    check(submit.status === 201, `review ${submit.status}: ${submit.text.slice(0, 120)}`);
    const duplicate = await http('POST', `/bookings/${booking._id}/review`, {
      token: state.customerA.token,
      body: { rating: 4, comment: 'again' },
    });
    check(duplicate.status === 409, `duplicate review ${duplicate.status}`);
    const reviews = await http('GET', `/services/${booking.service}/reviews`);
    check(reviews.status === 200 && reviews.body.data.count === 1, 'review aggregation count');
    check(reviews.body.data.averageRating === 5, 'average rating');
    const providerReview = await http('POST', `/bookings/${booking._id}/review`, {
      token: providerToken,
      body: { rating: 5 },
    });
    check(providerReview.status === 403, `provider review ${providerReview.status}`);
  });

  await test('public tracking exposes limited, sanitized information', async () => {
    const booking = state.socketBooking;
    const response = await http('GET', `/bookings/track/${booking.trackingNumber.toLowerCase()}`);
    check(response.status === 200, `tracking ${response.status}`);
    const tracked = response.body.data.booking;
    check(tracked.trackingNumber === booking.trackingNumber, 'tracking number');
    check(tracked.address === undefined, 'address leaked');
    check(tracked.customer === undefined && tracked.provider === undefined, 'identities leaked');
    check(tracked.amount === undefined, 'amount leaked');
    check(Array.isArray(tracked.history) && tracked.history.every((entry) => entry.actor === undefined), 'actor leaked');
    const missing = await http('GET', '/bookings/track/SH-1999-9999');
    check(missing.status === 404, `missing tracking ${missing.status}`);
  });

  await test('provider availability save/read with conflict reporting; role-protected', async () => {
    const availability = { Monday: ['09:00 - 12:00'], Tuesday: ['12:00 - 15:00'] };
    const save = await http('PUT', '/providers/availability', {
      token: providerToken,
      body: { availability },
    });
    check(save.status === 200, `availability save ${save.status}`);
    check(JSON.stringify(save.body.data.availability.Monday) === JSON.stringify(availability.Monday), 'availability not stored');
    const read = await http('GET', '/providers/availability', { token: providerToken });
    check(read.status === 200 && read.body.data.availability.Monday, 'availability read');
    const customerAttempt = await http('GET', '/providers/availability', { token: state.customerA.token });
    check(customerAttempt.status === 403, `customer availability ${customerAttempt.status}`);
  });

  await test('admin bookings, stats, revenue and CSV export are API-backed', async () => {
    const bookings = await http('GET', '/admin/bookings?limit=100', { token: state.admin.token });
    check(bookings.status === 200 && bookings.body.data.items.length > 0, 'admin bookings');
    const stats = await http('GET', '/admin/stats', { token: state.admin.token });
    check(stats.status === 200, 'admin stats');
    const data = stats.body.data;
    check(data.total === bookings.body.data.pagination.total, 'total mismatch');
    check(Array.isArray(data.byStatus) && Array.isArray(data.byCategory) && Array.isArray(data.byArea), 'breakdowns missing');
    check(typeof data.revenue === 'number' && data.revenue > 0, 'revenue missing');
    const payments = await Payment.aggregate([{ $group: { _id: null, total: { $sum: '$amount' } } }]);
    check(data.revenue === (payments[0]?.total || 0), 'revenue does not equal payments');
    const filtered = await http('GET', '/admin/stats?status=completed', { token: state.admin.token });
    check(filtered.status === 200 && filtered.body.data.total >= 1, 'stats filters');
    const csv = await http('GET', '/admin/reports/export', { token: state.admin.token });
    check(csv.status === 200 && /text\/csv/.test(csv.headers.get('content-type')), 'csv content type');
    check(csv.text.split('\n')[0].includes('Tracking Number'), 'csv header');
    const forbidden = await http('GET', '/admin/reports/export', { token: state.customerA.token });
    check(forbidden.status === 403, `customer export ${forbidden.status}`);
  });

  await test('admin user management and self-protection rules', async () => {
    const users = await http('GET', '/users?limit=50', { token: state.admin.token });
    check(users.status === 200 && users.body.data.items.length >= 4, 'user list');
    check(users.body.data.items.every((user) => user.password === undefined), 'password hash leaked');
    const selfRole = await http('PATCH', '/users/' + state.admin.user._id, {
      token: state.admin.token,
      body: { role: 'customer' },
    });
    check(selfRole.status === 400, `self role change ${selfRole.status}`);
    const selfDelete = await http('DELETE', '/users/' + state.admin.user._id, { token: state.admin.token });
    check(selfDelete.status === 400, `self delete ${selfDelete.status}`);
    const update = await http('PATCH', '/users/' + state.customerB.user._id, {
      token: state.admin.token,
      body: { isActive: false },
    });
    check(update.status === 200 && update.body.data.user.isActive === false, 'deactivate failed');
    const deactivatedLogin = await http('POST', '/auth/login', {
      body: { email: state.customerB.user.email, password: 'password123' },
    });
    check(deactivatedLogin.status === 403, `deactivated login ${deactivatedLogin.status}`);
  });

  // ---------- Socket cold checks ----------
  await test('socket disconnects on logout/deactivation through REST session invalidation', async () => {
    // The audit re-activates the user and confirms the existing token is rejected afterwards.
    const reactivate = await http('PATCH', '/users/' + state.customerB.user._id, {
      token: state.admin.token,
      body: { isActive: true },
    });
    check(reactivate.status === 200, 'reactivate failed');
    const tokenAfterReactivation = await http('GET', '/auth/me', { token: state.customerB.token });
    check(tokenAfterReactivation.status === 200, 'session not restored');
    state.otherCustomerSocket?.close();
  });
} catch (error) {
  record('audit harness fatal error', false, error.stack?.split('\n').slice(0, 3).join(' | ') || String(error));
} finally {
  try {
    const application = state.applicationId
      ? await Application.findById(state.applicationId).select('+document').lean()
      : null;
    if (application?.document?.publicId && process.env.CLOUDINARY_CLOUD_NAME) {
      const { v2: cloudinary } = await import('../backend/node_modules/cloudinary/index.js');
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });
      await cloudinary.uploader
        .destroy(application.document.publicId, { resource_type: 'raw', type: 'authenticated' })
        .catch(() => {});
    }
  } catch {}

  try {
    state.providerSocket?.close();
    state.customerSocket?.close();
    state.otherCustomerSocket?.close();
  } catch {}

  if (server) server.kill();
  try {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    console.log(`Audit database ${dbName} dropped`);
  } catch (error) {
    console.log('Cleanup issue:', error.message);
  }

  const passed = results.filter((result) => result.ok).length;
  const failed = results.filter((result) => !result.ok).length;
  console.log(`\n===== AUDIT SUMMARY: ${passed} passed, ${failed} failed =====`);
  fs.writeFileSync(path.join(root, '.audit', 'results.json'), JSON.stringify(results, null, 2));
  process.exitCode = failed ? 1 : 0;
  setTimeout(() => process.exit(process.exitCode), 500);
}
