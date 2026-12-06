import { useLanguage } from '../../context/LanguageContext';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseMedical,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Wallet,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton, StatsSkeleton } from '../../components/ui/Skeleton';
import StatCard from '../../components/common/StatCard';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { bookingApi, walletApi } from '../../lib/services';
import { ACTIVE_STATUSES, formatPKR, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';
import useReconnectSync from '../../hooks/useReconnectSync';

export default function CustomerDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { unreadCount } = useNotifications();

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [bookings, wallet] = await Promise.all([
      bookingApi.list({ limit: 100 }),
      walletApi.get().catch(() => null),
    ]);
    return { bookings: bookings.items || [], wallet };
  }, []);

  useEffect(() => {
    const onUpdate = () => reload();
    window.addEventListener('sahulat:booking-updated', onUpdate);
    return () => window.removeEventListener('sahulat:booking-updated', onUpdate);
  }, [reload]);

  useReconnectSync(reload);

  const bookings = data?.bookings || [];
  const wallet = data?.wallet;
  const count = (status) => bookings.filter((booking) => booking.status === status).length;
  const activeCount = bookings.filter((booking) => ACTIVE_STATUSES.includes(booking.status)).length;
  const unpaidCompleted = bookings.filter(
    (booking) => booking.status === 'completed' && !booking.isPaid
  );

  return (
    <div className="space-y-6">
      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            {t("Customer portal")}
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">{t("Welcome back,")} {user?.name}</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Book verified home and healthcare professionals, follow each job live, and settle
            completed bookings from your Sahulat Wallet.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/services">
            <Button>
              <BriefcaseMedical className="h-4 w-4" />
              {t("Browse services")}
            </Button>
          </Link>
          <Link to="/bookings">
            <Button variant="outline">
              <ClipboardList className="h-4 w-4" />
              {t("My bookings")}
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <>
          <StatsSkeleton count={4} />
          <ListSkeleton rows={3} />
        </>
      ) : error ? (
        <ErrorState title="Could not load your dashboard" message={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={t("Total bookings")} value={bookings.length} icon={ClipboardList} />
            <StatCard
              label={t("Awaiting provider")}
              value={count('requested')}
              icon={Clock3}
              tone="text-amber-600"
              hint="Requests not accepted yet"
            />
            <StatCard
              label={t("Active jobs")}
              value={activeCount}
              icon={BriefcaseMedical}
              tone="text-indigo-600"
              hint="Accepted, on the way or in progress"
            />
            <StatCard
              label={t("Completed")}
              value={count('completed')}
              icon={CheckCircle2}
              tone="text-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="card-base bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white lg:col-span-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  {t("Sahulat Wallet")}
                </p>
                <Wallet className="h-5 w-5 text-teal-400" />
              </div>
              <p className="mt-4 text-3xl font-extrabold tracking-tight">
                {wallet ? formatPKR(wallet.balance) : '—'}
              </p>
              <p className="mt-1 text-xs text-slate-400">{t("Balance reported by the API")}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to="/wallet">
                  <Button size="sm">
                    {t("Open wallet")}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                {unreadCount > 0 && (
                  <Link to="/notifications">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-white/20 bg-white/10 text-white hover:bg-white/20"
                    >
                      {unreadCount} new
                    </Button>
                  </Link>
                )}
              </div>
            </div>

            <div className="card-base overflow-hidden lg:col-span-2">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <h3 className="text-sm font-bold text-slate-900">{t("Recent bookings")}</h3>
                <Link to="/bookings" className="text-xs font-semibold text-brand-600 hover:underline">
                  View all →
                </Link>
              </div>

              {bookings.length === 0 ? (
                <EmptyState
                  title={t("No bookings yet")}
                  description="Browse verified services and create your first booking."
                  action={
                    <Link to="/services">
                      <Button size="sm">{t("Browse services")}</Button>
                    </Link>
                  }
                />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {bookings.slice(0, 5).map((booking) => (
                    <li key={booking._id}>
                      <Link
                        to={`/bookings/${booking._id}`}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-700">
                              {booking.trackingNumber}
                            </span>
                            <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                            {booking.serviceName}
                          </p>
                          <p className="text-xs text-slate-500">
                            {booking.area} · {formatDateTime(booking.scheduledAt)}
                          </p>
                        </div>
                        <p className="text-sm font-bold text-slate-900">{formatPKR(booking.amount)}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {unpaidCompleted.length > 0 && (
            <div className="card-base flex flex-wrap items-center justify-between gap-4 border-amber-200 bg-amber-50/60 p-5">
              <div>
                <p className="text-sm font-bold text-amber-900">
                  {unpaidCompleted.length} completed{' '}
                  {unpaidCompleted.length === 1 ? 'booking needs' : 'bookings need'} payment
                </p>
                <p className="mt-0.5 text-xs text-amber-800">
                  Only completed bookings can be paid from the Sahulat Wallet.
                </p>
              </div>
              <Link to="/wallet">
                <Button size="sm" variant="secondary">
                  Pay from wallet
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
