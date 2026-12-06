import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, RefreshCw, Receipt as ReceiptIcon, XCircle } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import BookingCard from '../../components/bookings/BookingCard';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PaymentDialog from '../../components/payments/PaymentDialog';
import { useToast } from '../../context/ToastContext';
import { bookingApi, walletApi } from '../../lib/services';
import { BOOKING_STATUSES, statusLabel } from '../../lib/constants';
import useReconnectSync from '../../hooks/useReconnectSync';

const PAGE_SIZE = 10;

export default function CustomerBookings() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [payTarget, setPayTarget] = useState(null);
  const [walletBalance, setWalletBalance] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingApi.list({
        ...(statusFilter && { status: statusFilter }),
        page,
        limit: PAGE_SIZE,
      });
      setBookings(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load bookings');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  useReconnectSync(loadBookings);

  const refreshWallet = useCallback(() => {
    walletApi
      .get()
      .then((data) => setWalletBalance(data.balance))
      .catch(() => setWalletBalance(null));
  }, []);

  useEffect(() => {
    refreshWallet();
  }, [refreshWallet]);

  useEffect(() => {
    const onUpdate = () => loadBookings();
    window.addEventListener('sahulat:booking-updated', onUpdate);
    return () => window.removeEventListener('sahulat:booking-updated', onUpdate);
  }, [loadBookings]);

  const handleCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await bookingApi.updateStatus(cancelTarget._id, 'cancelled');
      toast.success(`Booking ${cancelTarget.trackingNumber} cancelled`);
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      toast.error(err.message || 'Could not cancel this booking');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === ''
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          {BOOKING_STATUSES.map((status) => (
            <button
              key={status.value}
              type="button"
              onClick={() => {
                setStatusFilter(status.value);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === status.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>

        <Button variant="outline" size="sm" onClick={loadBookings}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState title="Could not load bookings" message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title={statusFilter ? `No ${statusLabel(statusFilter).toLowerCase()} bookings` : 'No bookings yet'}
          description={
            statusFilter
              ? 'Try another status filter or view all bookings.'
              : 'Browse verified services and create your first booking to see it here.'
          }
          action={
            <Link to="/services">
              <Button>Browse services</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const canCancel = ['requested', 'accepted'].includes(booking.status);
              return (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  actions={
                    <>
                      {canCancel && (
                        <Button size="sm" variant="outline" onClick={() => setCancelTarget(booking)}>
                          <XCircle className="h-3.5 w-3.5" />
                          Cancel
                        </Button>
                      )}
                      {booking.status === 'completed' && !booking.isPaid && (
                        <Button size="sm" onClick={() => setPayTarget(booking)}>
                          <CreditCard className="h-3.5 w-3.5" />
                          Pay now
                        </Button>
                      )}
                      {booking.isPaid && (
                        <Link to={`/bookings/${booking._id}/receipt`}>
                          <Button size="sm" variant="outline">
                            <ReceiptIcon className="h-3.5 w-3.5" />
                            Receipt
                          </Button>
                        </Link>
                      )}
                    </>
                  }
                />
              );
            })}
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="card-base overflow-hidden">
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <Badge tone="unpaid">Unpaid</Badge>
        <span>Payments are only accepted for completed bookings.</span>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel this booking?"
        description={
          cancelTarget
            ? `Booking ${cancelTarget.trackingNumber} will move to Cancelled. This action can only be taken before the provider is on the way.`
            : ''
        }
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        loading={cancelling}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleCancel}
      />

      <PaymentDialog
        open={Boolean(payTarget)}
        booking={payTarget}
        walletBalance={walletBalance}
        onClose={() => setPayTarget(null)}
        onPaid={() => {
          refreshWallet();
          loadBookings();
        }}
      />
    </div>
  );
}
