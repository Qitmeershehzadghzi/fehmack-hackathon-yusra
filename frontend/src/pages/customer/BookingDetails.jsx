import { useLanguage } from '../../context/LanguageContext';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CreditCard,
  MapPin,
  Receipt as ReceiptIcon,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton } from '../../components/ui/Skeleton';
import BookingStatusTimeline from '../../components/bookings/BookingStatusTimeline';
import BookingInnovations from '../../components/bookings/BookingInnovations';
import ReviewForm from '../../components/bookings/ReviewForm';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaymentDialog from '../../components/payments/PaymentDialog';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useToast } from '../../context/ToastContext';
import { bookingApi, serviceApi, walletApi } from '../../lib/services';
import {
  STATUS_ACTION_LABELS,
  STATUS_TRANSITIONS,
  categoryLabel,
  formatPKR,
  statusLabel,
} from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import useReconnectSync from '../../hooks/useReconnectSync';

export default function BookingDetails() {
  const { t } = useLanguage();
  const { id } = useParams();
  const { isCustomer, isProvider, isAdmin } = useAuth();
  const { socketConnected } = useNotifications();
  const toast = useToast();

  const [booking, setBooking] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [review, setReview] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null);
  const [payOpen, setPayOpen] = useState(false);
  const hasLoadedRef = useRef(false);

  const load = useCallback(async () => {
    // Keep the page mounted on silent refreshes (e.g. after a payment) so an
    // open success dialog is not unmounted before the user can open the receipt.
    if (!hasLoadedRef.current) setLoading(true);
    setError('');
    try {
      const data = await bookingApi.get(id);
      setBooking(data);
      const paid = await bookingApi.getReceipt(id).catch(() => null);
      setReceipt(paid);
      if (isCustomer) {
        const wallet = await walletApi.get().catch(() => null);
        setWalletBalance(wallet?.balance ?? null);
        if (data.status === 'completed' && data.service) {
          const published = await serviceApi.reviews(data.service).catch(() => null);
          setReview((published?.reviews || []).find((item) => String(item.booking) === id) || null);
        } else {
          setReview(null);
        }
      }
    } catch (err) {
      setError(err.message || 'Could not load this booking');
    } finally {
      hasLoadedRef.current = true;
      setLoading(false);
    }
  }, [id, isCustomer]);

  useEffect(() => {
    load();
  }, [load]);

  useReconnectSync(load);

  useEffect(() => {
    const onUpdate = (event) => {
      if (String(event.detail?._id ?? '') === id) load();
    };
    window.addEventListener('sahulat:booking-updated', onUpdate);
    return () => window.removeEventListener('sahulat:booking-updated', onUpdate);
  }, [id, load]);

  const bookingStatus = booking?._id === id ? booking.status : undefined;
  useEffect(() => {
    if (!isCustomer || !bookingStatus || ['completed', 'cancelled'].includes(bookingStatus)) return;
    let stopped = false;
    let timer;

    // Reconcile with the API if a socket event is missed.
    const sync = async () => {
      try {
        const latest = await bookingApi.get(id);
        if (!stopped) {
          setBooking((current) => current?._id === id &&
            (latest.history?.length ?? 0) > (current.history?.length ?? 0) ? latest : current);
        }
      } catch {
        // Keep the current timeline and retry on the next check.
      } finally {
        if (!stopped) timer = window.setTimeout(sync, 5000);
      }
    };

    timer = window.setTimeout(sync, 5000);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [id, isCustomer, bookingStatus]);

  const changeStatus = async (status) => {
    setUpdating(true);
    try {
      await bookingApi.updateStatus(id, status);
      toast.success(`Booking moved to ${statusLabel(status)}`);
      setConfirmAction(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Could not update the booking status');
    } finally {
      setUpdating(false);
    }
  };

  const backTo = isAdmin ? '/admin/bookings' : isProvider ? '/provider/jobs' : '/bookings';
  const isPaid = Boolean(receipt);

  if (loading) return <ListSkeleton rows={3} />;

  if (error || !booking) {
    return (
      <>
        <ErrorState title="Booking not available" message={error || 'This booking does not exist.'} onRetry={load} />
        <div className="mt-4 text-center">
          <Link to={backTo} className="text-sm font-semibold text-brand-600 hover:underline">
            ← Back to bookings
          </Link>
        </div>
      </>
    );
  }

  const providerActions = isProvider ? STATUS_TRANSITIONS[booking.status] || [] : [];
  const customerCanCancel = isCustomer && ['requested', 'accepted'].includes(booking.status);
  const customerCanPay = isCustomer && booking.status === 'completed' && !isPaid;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to bookings
        </Link>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="card-base p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-sm font-bold text-slate-900">
                {booking.trackingNumber}
              </span>
              <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
              <Badge tone={booking.category}>{categoryLabel(booking.category)}</Badge>
              <Badge tone={isPaid ? 'paid' : 'unpaid'}>{isPaid ? 'Paid' : 'Unpaid'}</Badge>
            </div>
            <h1 className="mt-3 text-xl font-extrabold tracking-tight text-slate-900">
              {booking.serviceName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4" />
                {booking.area}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-4 w-4" />
                {formatDateTime(booking.scheduledAt)}
              </span>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-slate-400">{t("Amount")}</p>
            <p className="text-2xl font-extrabold text-slate-900">{formatPKR(booking.amount)}</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t("Address")}</p>
            <p className="mt-1 text-sm font-medium text-slate-800">{booking.address}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{t("Booked on")}</p>
            <p className="mt-1 text-sm font-medium text-slate-800">{formatDateTime(booking.createdAt)}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
          {providerActions.map((nextStatus) => (
            <Button
              key={nextStatus}
              size="sm"
              variant={nextStatus === 'cancelled' ? 'danger' : 'primary'}
              loading={updating}
              onClick={() =>
                ['completed', 'cancelled'].includes(nextStatus)
                  ? setConfirmAction(nextStatus)
                  : changeStatus(nextStatus)
              }
            >
              {STATUS_ACTION_LABELS[nextStatus] || statusLabel(nextStatus)}
            </Button>
          ))}

          {customerCanCancel && (
            <Button size="sm" variant="outline" onClick={() => setConfirmAction('cancelled')}>
              <XCircle className="h-3.5 w-3.5" />
              Cancel booking
            </Button>
          )}

          {customerCanPay && (
            <Button size="sm" onClick={() => setPayOpen(true)}>
              <CreditCard className="h-3.5 w-3.5" />
              Pay with wallet
            </Button>
          )}

          {isPaid && (
            <Link to={`/bookings/${booking._id}/receipt`}>
              <Button size="sm" variant="outline">
                <ReceiptIcon className="h-3.5 w-3.5" />
                View receipt
              </Button>
            </Link>
          )}

          {isAdmin && (
            <p className="text-xs text-slate-500">
              Admins can review every booking; status changes stay with the assigned provider.
            </p>
          )}
        </div>
      </div>

      <div className="card-base p-5">
        <h2 className="text-sm font-bold text-slate-900">{t("Live status timeline")}</h2>
        <p className="mb-4 mt-0.5 text-xs text-slate-500">
          {t(socketConnected ? 'Live connection active.' : 'Live connection unavailable.')}{' '}
          {t('Customer booking status is also checked automatically while the booking is active.')}
        </p>
        <BookingStatusTimeline status={booking.status} history={booking.history || []} />
      </div>

      {isCustomer && booking.status === 'completed' && (
        <ReviewForm bookingId={booking._id} existingReview={review} onSubmitted={setReview} />
      )}

      <BookingInnovations booking={booking} isCustomer={isCustomer} isProvider={isProvider} />

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction === 'cancelled'
            ? 'Cancel this booking?'
            : `Mark booking as ${statusLabel(confirmAction)}?`
        }
        description={
          confirmAction === 'cancelled'
            ? 'The booking will move to Cancelled and both sides are notified. The backend only allows cancellation before the provider is on the way.'
            : 'Completing the booking unlocks wallet payment for the customer and cannot be undone.'
        }
        confirmLabel={confirmAction === 'cancelled' ? 'Cancel booking' : 'Mark completed'}
        loading={updating}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => changeStatus(confirmAction)}
      />

      <PaymentDialog
        open={payOpen}
        booking={booking}
        walletBalance={walletBalance}
        onClose={() => setPayOpen(false)}
        onPaid={() => load()}
      />
    </div>
  );
}
