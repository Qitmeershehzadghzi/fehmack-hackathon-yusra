const COLORS = {
  active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  completed: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  archived: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  high: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  medium: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  low: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  admin: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  user: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  default: 'bg-brand-50 text-brand-700 ring-brand-600/20',
};

export default function Badge({ children, tone = 'default', className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ring-1 ring-inset ${COLORS[tone] || COLORS.default} ${className}`}
    >
      {children}
    </span>
  );
}
