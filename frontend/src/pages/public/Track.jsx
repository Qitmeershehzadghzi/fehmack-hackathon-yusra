import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, Search, ShieldCheck } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import BookingStatusTimeline from '../../components/bookings/BookingStatusTimeline';
import { bookingApi } from '../../lib/services';
import { categoryLabel, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

/**
 * Public tracking uses GET /bookings/track/:trackingNumber. The API only
 * returns the tracking number, service, category, area, status, schedule and
 * read-only history — never addresses, identities or payment amounts.
 */
export default function Track() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [trackingNumber, setTrackingNumber] = useState((searchParams.get('tracking') || '').toUpperCase());
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookup = useCallback(async (value) => {
    const clean = value.trim().toUpperCase();
    if (!clean) {
      setError('Enter the tracking number from your booking confirmation.');
      return;
    }
    setLoading(true);
    setError('');
    setBooking(null);
    try {
      setBooking(await bookingApi.track(clean));
    } catch (err) {
      setError(
        err.status === 404
          ? `No booking found for ${clean}. Check the number and try again.`
          : err.message || 'Could not look up this booking right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initial = searchParams.get('tracking');
    if (initial) lookup(initial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSubmit = (event) => {
    event.preventDefault();
    if (trackingNumber.trim()) setSearchParams({ tracking: trackingNumber.trim().toUpperCase() });
    lookup(trackingNumber);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Public tracking</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Where is my booking?
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter the tracking number you received when the booking was created (for example
          <span className="mx-1 font-mono font-semibold">SH-2026-0001</span>). Anyone with the number
          sees the limited view below — no address, contact details or payment information.
        </p>
      </div>

      <form onSubmit={onSubmit} className="card-base mt-6 flex flex-col gap-3 p-4 sm:flex-row sm:p-5">
        <div className="flex-1">
          <label htmlFor="tracking" className="sr-only">
            Tracking number
          </label>
          <input
            id="tracking"
            value={trackingNumber}
            onChange={(event) => setTrackingNumber(event.target.value.toUpperCase())}
            placeholder="SH-2026-0001"
            autoComplete="off"
            maxLength={40}
            className="input-base font-mono uppercase tracking-wide"
          />
        </div>
        <Button type="submit" loading={loading} className="sm:w-40">
          {!loading && <Search className="h-4 w-4" />}
          Track booking
        </Button>
      </form>

      {error && (
        <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {booking ? (
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="card-base p-6 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold text-slate-500">{booking.trackingNumber}</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">{booking.serviceName}</h2>
              </div>
              <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Service</dt>
                <dd className="mt-1 font-medium text-slate-700">
                  {categoryLabel(booking.category)} · {booking.area}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Scheduled slot
                </dt>
                <dd className="mt-1 font-medium text-slate-700">{formatDateTime(booking.scheduledAt)}</dd>
              </div>
            </dl>

            <div className="mt-6">
              <BookingStatusTimeline status={booking.status} history={booking.history} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="card-base p-5">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Limited public view
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                This page only shows what the API exposes publicly: tracking number, service, area,
                status, schedule and history. Full details stay in your signed-in dashboard.
              </p>
            </div>

            <div className="card-base p-5 text-sm text-slate-600">
              <p className="font-bold text-slate-900">Need to make changes?</p>
              <p className="mt-1 text-xs">
                Sign in to cancel an eligible booking, follow live updates or pay a completed job.
              </p>
              <Link
                to="/login"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:underline"
              >
                Sign in to Sahulat
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        !loading &&
        !error && (
          <div className="mt-6">
            <EmptyState
              icon={Clock}
              title="Tracking shows the latest recorded status"
              description="Once you enter a valid tracking number, the backend returns the current status and its append-only history. Use the receipt if you only need payment proof."
            />
          </div>
        )
      )}

      <p className="mt-8 flex items-center gap-1.5 text-xs text-slate-400">
        <MapPin className="h-3.5 w-3.5" />
        Sahulat serves Karachi areas only in this demo.
      </p>
    </div>
  );
}
