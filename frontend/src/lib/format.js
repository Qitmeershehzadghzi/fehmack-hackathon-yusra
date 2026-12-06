import { statusLabel } from './constants';

export const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatCurrency = (value = 0) =>
  new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR' }).format(value || 0);

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'U';

/**
 * Notifications from the API only carry `type`, `status` and `trackingNumber`,
 * so display text is derived from those fields instead of invented content.
 */
export const notificationTitle = (notification) =>
  notification?.type === 'new_job' ? 'New job request' : 'Booking status updated';

export const notificationMessage = (notification) => {
  const tracking = notification?.trackingNumber || 'your booking';
  const status = statusLabel(notification?.status);
  return notification?.type === 'new_job'
    ? `${tracking} is awaiting your response.`
    : `${tracking} is now ${status}.`;
};
