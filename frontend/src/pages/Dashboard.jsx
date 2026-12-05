import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  Users,
  ArrowRight,
  Plus,
  Activity,
  Tag,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SectionLoader } from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import { formatDate } from '../lib/format';

const STATS = [
  { key: 'totalItems', label: 'Total records', icon: FolderKanban, tone: 'bg-brand-50 text-brand-600' },
  { key: 'active', label: 'Active', icon: Activity, tone: 'bg-emerald-50 text-emerald-600' },
  { key: 'pending', label: 'Pending', icon: Clock3, tone: 'bg-amber-50 text-amber-600' },
  { key: 'completed', label: 'Completed', icon: CheckCircle2, tone: 'bg-sky-50 text-sky-600' },
];

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/dashboard/summary')
      .then((res) => {
        if (active) setSummary(res.data);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <SectionLoader />;

  const statusCounts = summary?.statusCounts || {};
  const values = {
    totalItems: summary?.totalItems ?? 0,
    active: statusCounts.active ?? 0,
    pending: statusCounts.pending ?? 0,
    completed: statusCounts.completed ?? 0,
  };
  const maxCategory = Math.max(1, ...(summary?.categories || []).map((c) => c.count));

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-brand-900 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-300">
            {isAdmin ? 'Admin workspace' : 'Your workspace'}
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight">
            Hi {user?.name?.split(' ')[0] || 'there'} 👋
          </h2>
          <p className="mt-1 max-w-lg text-sm text-slate-300">
            Here is what is happening with your records today.
          </p>
        </div>
        <Link
          to="/records"
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
        >
          <Plus className="h-4 w-4" /> New record
        </Link>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map(({ key, label, icon: Icon, tone }) => (
          <div key={key} className="card-base p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {values[key]}
                </p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent records */}
        <div className="card-base overflow-hidden lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent records</h3>
              <p className="text-xs text-slate-500">Latest activity in your workspace</p>
            </div>
            <Link
              to="/records"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary?.recentItems?.length ? (
            <ul className="divide-y divide-slate-100">
              {summary.recentItems.map((item) => (
                <li key={item._id} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                    <Tag className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.category} · {formatDate(item.createdAt)}
                    </p>
                  </div>
                  <Badge tone={item.status}>{item.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={FolderKanban}
              title="No records yet"
              description="Create your first record to see it here."
              action={
                <Link
                  to="/records"
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Add a record →
                </Link>
              }
            />
          )}
        </div>

        {/* Side panel */}
        <div className="space-y-6 lg:col-span-2">
          <div className="card-base p-5">
            <h3 className="text-sm font-bold text-slate-900">Top categories</h3>
            <p className="text-xs text-slate-500">Where most of your records live</p>

            {summary?.categories?.length ? (
              <div className="mt-4 space-y-3.5">
                {summary.categories.map((category) => (
                  <div key={category.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{category.name}</span>
                      <span className="font-semibold text-slate-500">{category.count}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500"
                        style={{ width: `${(category.count / maxCategory) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm text-slate-500">No categories yet.</p>
            )}
          </div>

          {isAdmin && (
            <div className="card-base p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    Total users
                  </p>
                  <p className="text-2xl font-bold tracking-tight text-slate-900">
                    {summary?.totalUsers ?? 0}
                  </p>
                </div>
              </div>
              <Link
                to="/users"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
              >
                Manage users <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
