import api from './api';

/**
 * Central API surface. Every function returns the `data` payload of the
 * backend envelope `{ success, message?, data }` and never fabricates results.
 * Endpoints mirror backend/src/routes (auth, sahulat, users).
 */

const unwrap = (request) => request.then((response) => response.data);

export const authApi = {
  login: (payload) => unwrap(api.post('/auth/login', payload)),
  register: (payload) => unwrap(api.post('/auth/register', payload)),
  me: () => unwrap(api.get('/auth/me')),
  updateMe: (payload) => unwrap(api.patch('/auth/me', payload)),
  changePassword: (payload) => unwrap(api.patch('/auth/password', payload)),
};

export const serviceApi = {
  /** GET /services?category=&search=&page=&limit= — public, verified providers only. */
  list: (params = {}) => unwrap(api.get('/services', { params })),

  /** GET /services/recommended — Smart Match ranked services with Trust Scores. */
  recommended: (params = {}) => unwrap(api.get('/services/recommended', { params })),

  /** POST /services — verified providers only. */
  create: (payload) => unwrap(api.post('/services', payload)).then((data) => data.service),

  /**
   * The API exposes no GET /services/:id endpoint, so a single service is
   * resolved from the public listing (up to 100 items) instead of inventing one.
   */
  getById: async (serviceId) => {
    const data = await serviceApi.list({ limit: 100 });
    const service = (data.items || []).find((item) => item._id === serviceId);
    if (!service) {
      const error = new Error('Service not found');
      error.status = 404;
      throw error;
    }
    return service;
  },

  /** GET /services/:id/reviews — public ratings and comments. */
  reviews: (serviceId) => unwrap(api.get(`/services/${serviceId}/reviews`)),
};

export const providerApi = {
  getMyApplication: () => unwrap(api.get('/providers/applications/me')).then((data) => data.application),
  submitApplication: ({ description, file }, onUploadProgress) => {
    const form = new FormData();
    form.append('description', description);
    form.append('document', file);
    return unwrap(
      api.post('/providers/applications', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress,
      })
    ).then((data) => data.application);
  },
  listApplications: (params = {}) => unwrap(api.get('/admin/provider-applications', { params })),
  reviewApplication: (applicationId, payload) =>
    unwrap(api.patch(`/admin/provider-applications/${applicationId}`, payload)).then(
      (data) => data.application
    ),
  downloadDocument: (applicationId) =>
    api.get(`/providers/applications/${applicationId}/document`, { responseType: 'blob' }),
};

export const bookingApi = {
  list: (params = {}) => unwrap(api.get('/bookings', { params })),
  listAdmin: (params = {}) => unwrap(api.get('/admin/bookings', { params })),
  get: (bookingId) => unwrap(api.get(`/bookings/${bookingId}`)).then((data) => data.booking),
  create: (payload) => unwrap(api.post('/bookings', payload)).then((data) => data.booking),
  updateStatus: (bookingId, status) =>
    unwrap(api.patch(`/bookings/${bookingId}/status`, { status })).then((data) => data.booking),
  pay: (bookingId, idempotencyKey) =>
    unwrap(
      api.post(`/bookings/${bookingId}/pay`, {}, {
        headers: { 'Idempotency-Key': idempotencyKey },
      })
    ),
  getReceipt: (bookingId) =>
    unwrap(api.get(`/bookings/${bookingId}/receipt`)).then((data) => data.receipt),

  /** GET /bookings/track/:trackingNumber — public, sanitized tracking. */
  track: (trackingNumber) =>
    unwrap(api.get(`/bookings/track/${encodeURIComponent(trackingNumber)}`)).then(
      (data) => data.booking
    ),

  /** POST /bookings/:id/review — the customer reviews a completed booking once. */
  review: (bookingId, payload) =>
    unwrap(api.post(`/bookings/${bookingId}/review`, payload)).then((data) => data.review),

  /** SecureStart OTP endpoints */
  getOtp: (bookingId) => unwrap(api.get(`/bookings/${bookingId}/otp`)),
  verifyOtp: (bookingId, otp) => unwrap(api.post(`/bookings/${bookingId}/verify-otp`, { otp })),

  /** Sahulat Connect chat endpoints */
  listMessages: (bookingId) =>
    unwrap(api.get(`/bookings/${bookingId}/messages`)).then((data) => data.messages || []),
  sendMessage: (bookingId, text) =>
    unwrap(api.post(`/bookings/${bookingId}/messages`, { text })).then((data) => data.message),
};

export const assistantApi = {
  query: (query) => unwrap(api.post('/assistant/query', { query })),
};

export const availabilityApi = {
  /** GET /providers/availability — provider's saved weekly slots. */
  get: () => unwrap(api.get('/providers/availability')),

  /** PUT /providers/availability — saves slots and returns advisory conflicts. */
  save: (availability) =>
    unwrap(api.put('/providers/availability', { availability })),
};

export const walletApi = {
  get: () => unwrap(api.get('/wallet')),
};

export const notificationApi = {
  list: (params = {}) => unwrap(api.get('/notifications', { params })),
  markRead: (notificationId) => unwrap(api.patch(`/notifications/${notificationId}/read`)),
  markAllRead: () => unwrap(api.patch('/notifications/read-all')),
};

export const adminApi = {
  /** GET /admin/stats — every figure is aggregated by the backend. */
  stats: (params = {}) => unwrap(api.get('/admin/stats', { params })),

  /** GET /admin/reports/export — CSV generated by the API from the same filters. */
  exportReport: (params = {}) =>
    api.get('/admin/reports/export', { params, responseType: 'blob' }),
};

export const userApi = {
  list: (params = {}) => unwrap(api.get('/users', { params })),
  update: (userId, payload) => unwrap(api.patch(`/users/${userId}`, payload)).then((data) => data.user),
  remove: (userId) => unwrap(api.delete(`/users/${userId}`)),
};
