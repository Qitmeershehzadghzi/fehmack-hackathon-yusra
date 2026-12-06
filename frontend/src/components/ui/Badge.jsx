const COLORS = {
  requested: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  accepted: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  on_the_way: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  in_progress: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  completed: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  cancelled: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  unpaid: 'bg-amber-50 text-amber-700 ring-amber-600/20',

  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  home: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  health: 'bg-teal-50 text-teal-800 ring-teal-600/20',

  admin: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  provider: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  customer: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  user: 'bg-slate-100 text-slate-600 ring-slate-500/20',

  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  inactive: 'bg-slate-100 text-slate-600 ring-slate-500/20',

  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  default: 'bg-brand-50 text-brand-700 ring-brand-600/20',
};

export default function Badge({ children, tone = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${COLORS[tone] || COLORS.default} ${className}`}
    >
      {children}
    </span>
  );
}
