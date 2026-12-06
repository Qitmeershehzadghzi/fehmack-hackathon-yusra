import { Link } from 'react-router-dom';
import { Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { ListSkeleton } from '../components/ui/Skeleton';
import { useNotifications } from '../context/NotificationContext';
import { useToast } from '../context/ToastContext';
import { notificationMessage, notificationTitle, formatDateTime } from '../lib/format';
import { statusLabel } from '../lib/constants';

export default function Notifications() {
  const {
    notifications,
    unreadCount,
    loading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const toast = useToast();

  const handleMarkOne = async (notificationId) => {
    try {
      await markAsRead(notificationId);
    } catch (err) {
      toast.error(err.message || 'Could not mark this notification as read');
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read');
    } catch (err) {
      toast.error(err.message || 'Could not mark all as read');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={unreadCount > 0 ? 'requested' : 'active'}>{unreadCount} unread</Badge>
          <p className="text-xs text-slate-500">
            Job requests and booking status changes are delivered live and stored by the API.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchNotifications}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          {unreadCount > 0 && (
            <Button size="sm" onClick={handleMarkAll}>
              <CheckCheck className="h-4 w-4" />
              Mark all as read
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <ListSkeleton rows={4} />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Booking status updates and new job alerts will appear here, and persist after a refresh."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const isRead = Boolean(notification.readAt);
            return (
              <div
                key={notification._id}
                className={`card-base flex flex-wrap items-center justify-between gap-4 p-4 ${
                  !isRead ? 'border-l-4 border-l-brand-600 bg-brand-50/20' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 rounded-lg p-2 ${
                      !isRead ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{notificationTitle(notification)}</p>
                    <p className="mt-0.5 text-sm text-slate-600">{notificationMessage(notification)}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone={notification.status}>{statusLabel(notification.status)}</Badge>
                      {notification.booking && (
                        <Link
                          to={`/bookings/${notification.booking}`}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          {notification.trackingNumber || 'Open booking'} →
                        </Link>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {formatDateTime(notification.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>

                {!isRead && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleMarkOne(notification._id)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    Mark read
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
