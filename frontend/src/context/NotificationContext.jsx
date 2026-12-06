import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { notificationApi } from '../lib/services';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { TOKEN_KEY } from '../lib/api';
import { notificationMessage } from '../lib/format';
import { statusLabel } from '../lib/constants';

const NotificationContext = createContext(null);

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used inside NotificationProvider');
  return ctx;
};

export function NotificationProvider({ children }) {
  const { token, isAuthenticated, isProvider } = useAuth();
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    setLoading(true);
    setError('');
    try {
      const data = await notificationApi.list({ limit: 50 });
      setNotifications(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      setError(err.message || 'Could not load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      disconnectSocket();
      setSocketConnected(false);
      setNotifications([]);
      setUnreadCount(0);
      return undefined;
    }

    fetchNotifications();
    const socket = connectSocket(token);
    if (!socket) return undefined;

    const syncUnread = () => {
      // REST resync keeps the badge correct after a reconnect or missed event.
      fetchNotifications();
    };

    const onConnect = () => {
      setSocketConnected(true);
      syncUnread();
      // Let data pages refresh themselves after a reconnect.
      window.dispatchEvent(new Event('sahulat:socket-connected'));
    };
    const onDisconnect = () => setSocketConnected(false);

    const onNewNotification = (notification) => {
      if (!notification?._id) return;
      setNotifications((prev) =>
        prev.some((item) => item._id === notification._id) ? prev : [notification, ...prev]
      );
      setUnreadCount((count) => count + 1);
      // A new job also arrives as `job:new`, so only one toast is shown for it.
      if (!(notification.type === 'new_job' && isProvider)) {
        toastRef.current.info(notificationMessage(notification));
      }
    };

    // Payload: { _id, status, trackingNumber } for the current user's booking/job.
    const onBookingUpdated = (payload) => {
      if (!payload?._id) return;
      window.dispatchEvent(new CustomEvent('sahulat:booking-updated', { detail: payload }));
      toastRef.current.info(
        `${payload.trackingNumber || 'Booking'} is now ${statusLabel(payload.status)}`
      );
      fetchNotifications();
    };

    const onNewJob = (payload) => {
      window.dispatchEvent(new CustomEvent('sahulat:job-new', { detail: payload }));
      if (isProvider) {
        toastRef.current.success(
          `New job request${payload?.trackingNumber ? `: ${payload.trackingNumber}` : ''}`
        );
      }
      fetchNotifications();
    };

    const onChatMessage = (payload) => {
      window.dispatchEvent(new CustomEvent('sahulat:chat-message', { detail: payload }));
      if (payload?.message?.text) {
        toastRef.current.info(
          `New message (${payload.trackingNumber || 'Chat'}): ${payload.message.text.slice(0, 40)}`
        );
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);
    socket.on('notification:new', onNewNotification);
    socket.on('booking:updated', onBookingUpdated);
    socket.on('job:new', onNewJob);
    socket.on('chat:message', onChatMessage);

    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onDisconnect);
      socket.off('notification:new', onNewNotification);
      socket.off('booking:updated', onBookingUpdated);
      socket.off('job:new', onNewJob);
      socket.off('chat:message', onChatMessage);
    };
  }, [isAuthenticated, token, isProvider, fetchNotifications]);

  const markAsRead = useCallback(async (notificationId) => {
    const data = await notificationApi.markRead(notificationId);
    const readAt = data?.notification?.readAt || new Date().toISOString();
    setNotifications((prev) =>
      prev.map((item) => (item._id === notificationId ? { ...item, readAt } : item))
    );
    setUnreadCount((count) => Math.max(0, count - 1));
  }, []);

  const markAllAsRead = useCallback(async () => {
    await notificationApi.markAllRead();
    const readAt = new Date().toISOString();
    setNotifications((prev) => prev.map((item) => ({ ...item, readAt: item.readAt || readAt })));
    setUnreadCount(0);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      error,
      socketConnected,
      fetchNotifications,
      markAsRead,
      markAllAsRead,
    }),
    [
      notifications,
      unreadCount,
      loading,
      error,
      socketConnected,
      fetchNotifications,
      markAsRead,
      markAllAsRead,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
