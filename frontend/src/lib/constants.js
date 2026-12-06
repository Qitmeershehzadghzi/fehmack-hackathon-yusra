/**
 * Domain constants shared across the app.
 * Values mirror the backend exactly (backend/src/models/Sahulat.js):
 * categories `home | health`, statuses `requested | accepted | on_the_way | in_progress | completed | cancelled`.
 */

export const ROLES = [
  {
    value: 'customer',
    label: 'Customer',
    description: 'Book verified home & health professionals and track every job live.',
  },
  {
    value: 'provider',
    label: 'Provider',
    description: 'Apply with documents, accept jobs and update status as work progresses.',
  },
  {
    value: 'admin',
    label: 'Admin',
    description: 'Verify providers, monitor every booking and review platform analytics.',
  },
];

export const SERVICE_CATEGORIES = [
  {
    value: 'home',
    label: 'Home Services',
    description: 'Electricians, plumbers, AC technicians, cleaners and home repairs.',
    examples: ['Electrician', 'Plumber', 'AC Service', 'Deep Cleaning'],
  },
  {
    value: 'health',
    label: 'Health Services',
    description: 'Home nursing, physiotherapy, lab sample collection and elder care.',
    examples: ['Home Nursing', 'Physiotherapy', 'Lab Collection', 'Elder Care'],
  },
];

const CATEGORY_LABELS = { home: 'Home', health: 'Health' };
export const categoryLabel = (value) => CATEGORY_LABELS[value] || value || '';

/** Backend transition map — the UI only offers actions the API allows. */
export const STATUS_TRANSITIONS = {
  requested: ['accepted', 'cancelled'],
  accepted: ['on_the_way', 'cancelled'],
  on_the_way: ['in_progress'],
  in_progress: ['completed'],
  completed: [],
  cancelled: [],
};

const STATUS_LABELS = {
  requested: 'Requested',
  accepted: 'Accepted',
  on_the_way: 'On the way',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const BOOKING_STATUSES = Object.keys(STATUS_TRANSITIONS).map((value) => ({
  value,
  label: STATUS_LABELS[value],
}));

export const statusLabel = (value) => STATUS_LABELS[value] || value || '—';

/** Labels for the next-status buttons shown to the assigned provider. */
export const STATUS_ACTION_LABELS = {
  accepted: 'Accept job',
  on_the_way: 'On the way',
  in_progress: 'Start job',
  completed: 'Mark completed',
  cancelled: 'Cancel',
};

export const ACTIVE_STATUSES = ['accepted', 'on_the_way', 'in_progress'];

export const ACTIVE_STEPS = ['requested', 'accepted', 'on_the_way', 'in_progress', 'completed'];

export const SERVICE_AREAS = [
  { value: 'gulshan-e-iqbal', label: 'Gulshan-e-Iqbal' },
  { value: 'dha', label: 'DHA' },
  { value: 'clifton', label: 'Clifton' },
  { value: 'pechs', label: 'PECHS' },
  { value: 'north-nazimabad', label: 'North Nazimabad' },
  { value: 'bahadurabad', label: 'Bahadurabad' },
  { value: 'gulistan-e-johar', label: 'Gulistan-e-Johar' },
  { value: 'saddar', label: 'Saddar' },
];

export const formatPKR = (amount = 0) => `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;

/** The API stores a real timestamp, so a time slot is converted to an ISO-8601 value. */
export const TIME_SLOTS = [
  { value: '09:00', label: '09:00 – 12:00' },
  { value: '12:00', label: '12:00 – 15:00' },
  { value: '15:00', label: '15:00 – 18:00' },
  { value: '18:00', label: '18:00 – 21:00' },
];

export const buildScheduledAt = (date, time = '09:00') =>
  date ? `${date}T${/^\d{2}:\d{2}$/.test(time) ? time : '09:00'}:00+05:00` : '';

export const PAYMENT_IDEMPOTENCY_STORAGE_KEY = 'sahulat_payment_keys';

export const generateIdempotencyKey = (prefix = 'pay') => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};
