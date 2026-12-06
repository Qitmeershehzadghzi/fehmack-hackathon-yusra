import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BellRing, RefreshCw } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import BookingCard from '../../components/bookings/BookingCard';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { bookingApi } from '../../lib/services';
import {
  BOOKING_STATUSES,
  STATUS_ACTION_LABELS,
  STATUS_TRANSITIONS,
  statusLabel,
} from '../../lib/constants';
import useReconnectSync from '../../hooks/useReconnectSync';

const PAGE_SIZE = 10;

export default function ProviderJobs() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [newJobAlert, setNewJobAlert] = useState(null);

  const loadJobs = useCallback(async () => {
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
      setError(err.message || 'Could not load your job queue');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useReconnectSync(loadJobs);

  useEffect(() => {
    const onJob = (event) => {
      if (event.detail?.trackingNumber) setNewJobAlert(event.detail);
      loadJobs();
    };
    window.addEventListener('sahulat:job-new', onJob);
    return () => window.removeEventListener('sahulat:job-new', onJob);
  }, [loadJobs]);

  const changeStatus = async (booking, status) => {
    setUpdatingId(booking._id);
    try {
      await bookingApi.updateStatus(booking._id, status);
      toast.success(`${booking.trackingNumber} → ${statusLabel(status)}`);
      setConfirmAction(null);
      await loadJobs();
    } catch (err) {
      toast.error(err.message || 'Could not update the job status');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="space-y-6">
      {newJobAlert && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900"
        >
          <div className="flex items-center gap-2 font-semibold">
            <BellRing className="h-4 w-4 text-teal-600" />
            New job request {newJobAlert.trackingNumber}
            {newJobAlert.serviceName ? ` · ${newJobAlert.serviceName}` : ''}
          </div>
          <div className="flex gap-2">
            <Link to={`/bookings/${newJobAlert._id}`}>
              <Button size="sm" variant="outline">
                Open job
              </Button>
            </Link>
            <Button size="sm" variant="ghost" onClick={() => setNewJobAlert(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}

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
            All jobs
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

        <Button variant="outline" size="sm" onClick={loadJobs}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState title="Could not load jobs" message={error} onRetry={loadJobs} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title={statusFilter ? `No ${statusLabel(statusFilter).toLowerCase()} jobs` : 'No jobs assigned yet'}
          description={
            statusFilter
              ? 'Try another filter. Only bookings assigned to your provider account are shown.'
              : 'Job requests appear here as soon as a customer books one of your services.'
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {bookings.map((booking) => {
              const transitions = STATUS_TRANSITIONS[booking.status] || [];
              return (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  showProvider={false}
                  actions={transitions.map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      size="sm"
                      variant={nextStatus === 'cancelled' ? 'outline' : 'primary'}
                      loading={updatingId === booking._id}
                      onClick={() =>
                        ['completed', 'cancelled'].includes(nextStatus)
                          ? setConfirmAction({ booking, status: nextStatus })
                          : changeStatus(booking, nextStatus)
                      }
                    >
                      {STATUS_ACTION_LABELS[nextStatus] || statusLabel(nextStatus)}
                    </Button>
                  ))}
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

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.status === 'cancelled'
            ? 'Cancel this job?'
            : 'Mark this job as completed?'
        }
        description={
          confirmAction?.status === 'cancelled'
            ? `Booking ${confirmAction?.booking?.trackingNumber} will be cancelled and the customer notified. The backend only allows cancellation before the job is in progress.`
            : `Completing ${confirmAction?.booking?.trackingNumber} unlocks wallet payment for the customer and cannot be reversed.`
        }
        confirmLabel={confirmAction?.status === 'cancelled' ? 'Cancel job' : 'Mark completed'}
        loading={Boolean(updatingId)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => changeStatus(confirmAction.booking, confirmAction.status)}
      />
    </div>
  );
}
