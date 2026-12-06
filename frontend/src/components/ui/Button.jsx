import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-500/40 shadow-sm disabled:bg-brand-300',
  secondary:
    'bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-400/40 disabled:bg-slate-400',
  outline:
    'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400/30 disabled:text-slate-400',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400/30',
  danger:
    'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500/40 disabled:bg-rose-300',
};

const SIZES = {
  sm: 'min-h-9 px-3 text-xs gap-1.5 rounded-xl',
  md: 'min-h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'min-h-11 px-5 text-sm gap-2 rounded-xl',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      data-variant={variant}
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
