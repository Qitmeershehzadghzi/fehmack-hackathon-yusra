import { useLanguage } from '../../context/LanguageContext';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ListChecks,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton, StatsSkeleton } from '../../components/ui/Skeleton';
import StatCard from '../../components/common/StatCard';
import { adminApi, bookingApi, providerApi } from '../../lib/services';
import { categoryLabel, formatPKR, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';
import useReconnectSync from '../../hooks/useReconnectSync';

const STATUS_COLORS = {
  requested: '#f59e0b',
  accepted: '#0ea5e9',
  on_the_way: '#6366f1',
  in_progress: '#8b5cf6',
  completed: '#10b981',
  cancelled: '#f43f5e',
};

export default function AdminDashboard() {
  const { t } = useLanguage();
  const { data, loading, error, reload } = useAsyncData(async () => {
    const [stats, applications, recent] = await Promise.all([
      adminApi.stats(),
      providerApi.listApplications({ status: 'pending', limit: 1 }),
      bookingApi.listAdmin({ limit: 5 }),
    ]);
    return {
      stats,
      pendingApplications: applications.pagination?.total || 0,
      recent: recent.items || [],
    };
  }, []);

  useEffect(() => {
    const onUpdate = () => reload();
    window.addEventListener('sahulat:booking-updated', onUpdate);
    return () => window.removeEventListener('sahulat:booking-updated', onUpdate);
  }, [reload]);

  useReconnectSync(reload);

  const stats = data?.stats;
  const pendingApplications = data?.pendingApplications ?? 0;
  const recent = data?.recent || [];

  const statusCount = (status) =>
    stats?.byStatus?.find((entry) => entry.value === status)?.count || 0;
  const activeCount = statusCount('on_the_way') + statusCount('in_progress');

  const statusChart = (stats?.byStatus || []).map((entry) => ({
    name: statusLabel(entry.value),
    count: entry.count,
    key: entry.value,
  }));
  const categoryChart = (stats?.byCategory || []).map((entry) => ({
    name: categoryLabel(entry.value),
    value: entry.count,
    key: entry.value,
  }));
  const areaChart = (stats?.byArea || []).slice(0, 8).map((entry) => ({
    name: entry.value,
    count: entry.count,
  }));

  return (
    <div className="space-y-6">
      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
            Admin operations
          </p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">{t("Platform overview")}</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Every figure below is aggregated by the backend from live bookings. Revenue counts
            simulated wallet payments only.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/providers">
            <Button variant="outline">
              <BadgeCheck className="h-4 w-4" />
              Provider approvals
              {pendingApplications > 0 && (
                <span className="ml-1 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {pendingApplications}
                </span>
              )}
            </Button>
          </Link>
          <Link to="/admin/bookings">
            <Button>
              <ClipboardList className="h-4 w-4" />
              All bookings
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
        <ErrorState title="Could not load analytics" message={error} onRetry={reload} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label={t("Total bookings")} value={stats.total} icon={ClipboardList} />
            <StatCard
              label={t("Simulated revenue")}
              value={formatPKR(stats.revenue)}
              icon={Banknote}
              tone="text-emerald-600"
              hint={`${stats.currency || 'PKR'} · wallet payments`}
            />
            <StatCard
              label="Requested"
              value={statusCount('requested')}
              icon={Clock3}
              tone="text-amber-600"
              hint="Awaiting provider response"
            />
            <StatCard
              label="Accepted"
              value={statusCount('accepted')}
              icon={ListChecks}
              tone="text-sky-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Active bookings"
              value={activeCount}
              icon={Truck}
              tone="text-indigo-600"
              hint="On the way or in progress"
            />
            <StatCard
              label={t("Completed")}
              value={statusCount('completed')}
              icon={CheckCircle2}
              tone="text-emerald-600"
            />
            <StatCard
              label={t("Cancelled")}
              value={statusCount('cancelled')}
              icon={XCircle}
              tone="text-rose-600"
            />
            <StatCard
              label="Pending provider apps"
              value={pendingApplications}
              icon={BadgeCheck}
              tone="text-violet-600"
              hint="Awaiting document review"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="card-base p-5">
              <h3 className="text-sm font-bold text-slate-900">Bookings by status</h3>
              <p className="text-xs text-slate-500">Backend aggregation of every booking.</p>
              <div className="mt-4 h-64">
                {statusChart.length === 0 ? (
                  <p className="pt-16 text-center text-xs text-slate-400">No bookings yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusChart} margin={{ top: 4, right: 8, bottom: 4, left: -18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} interval={0} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <Tooltip
                        contentStyle={{ borderRadius: 10, borderColor: '#e2e8f0', fontSize: 12 }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {statusChart.map((entry) => (
                          <Cell key={entry.key} fill={STATUS_COLORS[entry.key] || '#6366f1'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card-base p-5">
              <h3 className="text-sm font-bold text-slate-900">Bookings by category</h3>
              <p className="text-xs text-slate-500">Home vs health service demand.</p>
              <div className="mt-4 h-64">
                {categoryChart.length === 0 ? (
                  <p className="pt-16 text-center text-xs text-slate-400">No bookings yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryChart}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={54}
                        outerRadius={86}
                        paddingAngle={2}
                      >
                        {categoryChart.map((entry) => (
                          <Cell
                            key={entry.key}
                            fill={entry.key === 'home' ? '#f59e0b' : '#14b8a6'}
                          />
                        ))}
                      </Pie>
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Tooltip
                        contentStyle={{ borderRadius: 10, borderColor: '#e2e8f0', fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="card-base p-5 lg:col-span-2">
              <h3 className="text-sm font-bold text-slate-900">Bookings by area</h3>
              <p className="text-xs text-slate-500">
                Top service areas by booking volume (lower-cased by the API).
              </p>
              <div className="mt-4 h-72">
                {areaChart.length === 0 ? (
                  <p className="pt-16 text-center text-xs text-slate-400">No bookings yet.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      layout="vertical"
                      data={areaChart}
                      margin={{ top: 4, right: 16, bottom: 4, left: 24 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={110}
                        tick={{ fontSize: 11, fill: '#64748b' }}
                      />
                      <Tooltip
                        contentStyle={{ borderRadius: 10, borderColor: '#e2e8f0', fontSize: 12 }}
                      />
                      <Bar dataKey="count" fill="#4f46e5" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className="card-base overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">Latest bookings</h3>
              <Link to="/admin/bookings" className="text-xs font-semibold text-brand-600 hover:underline">
                View all →
              </Link>
            </div>
            {recent.length === 0 ? (
              <EmptyState title={t("No bookings yet")} description="Bookings will appear as customers create them." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th scope="col" className="px-5 py-3">Tracking #</th>
                      <th scope="col" className="px-5 py-3">Service</th>
                      <th scope="col" className="px-5 py-3">Area</th>
                      <th scope="col" className="px-5 py-3">Status</th>
                      <th scope="col" className="px-5 py-3">Scheduled</th>
                      <th scope="col" className="px-5 py-3 text-right">{t("Amount")}</th>
                      <th scope="col" className="px-5 py-3 text-right"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recent.map((booking) => (
                      <tr key={booking._id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-mono text-xs font-bold text-slate-800">
                          {booking.trackingNumber}
                        </td>
                        <td className="px-5 py-3 font-medium text-slate-900">{booking.serviceName}</td>
                        <td className="px-5 py-3 text-xs capitalize text-slate-600">{booking.area}</td>
                        <td className="px-5 py-3">
                          <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-500">
                          {formatDateTime(booking.scheduledAt)}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-slate-900">
                          {formatPKR(booking.amount)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link
                            to={`/bookings/${booking._id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
                          >
                            Open <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
