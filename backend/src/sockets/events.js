export const SOCKET_EVENTS = {
  NOTIFICATION_NEW: 'notification:new',
  JOB_NEW: 'job:new',
  BOOKING_UPDATED: 'booking:updated',
  CHAT_MESSAGE: 'chat:message',
};

export const userRoom = (id) => `user:${id}`;

export function emitToUser(io, userId, event, payload) {
  if (!io || !userId) return;
  io.to(userRoom(userId)).emit(event, payload);
}

export function publishNotification(io, notification) {
  if (!io || !notification) return;
  const recipientId = String(notification.recipient);
  emitToUser(io, recipientId, SOCKET_EVENTS.NOTIFICATION_NEW, notification);

  const event =
    notification.type === 'new_job'
      ? SOCKET_EVENTS.JOB_NEW
      : SOCKET_EVENTS.BOOKING_UPDATED;

  emitToUser(io, recipientId, event, {
    _id: notification.booking,
    status: notification.status,
    trackingNumber: notification.trackingNumber,
    serviceTitle: notification.serviceName,
  });
}
