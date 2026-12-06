import { CheckCircle2, Circle, Clock, XCircle } from 'lucide-react';
import { ACTIVE_STEPS, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import Badge from '../ui/Badge';
import { useLanguage } from '../../context/LanguageContext';

/**
 * Visual booking lifecycle. Reads the backend `status` and read-only `history`
 * array ([{ status, actor, at }]) — it never derives statuses on its own.
 */
export default function BookingStatusTimeline({ status, history = [] }) {
  const { t } = useLanguage();
  const isCancelled = status === 'cancelled';
  const currentIndex = ACTIVE_STEPS.indexOf(status);
  const sortedHistory = [...history].sort((a, b) => new Date(a.at) - new Date(b.at));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2" aria-label={t('Booking status steps')}>
        {ACTIVE_STEPS.map((step, index) => {
          const reached = !isCancelled && currentIndex >= index;
          const isCurrent = !isCancelled && currentIndex === index;
          return (
            <div key={step} className="flex items-center gap-2">
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                  isCurrent
                    ? 'bg-brand-600 text-white shadow-sm'
                    : reached
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {reached ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Circle className="h-3.5 w-3.5" />}
                {t(step, statusLabel(step))}
              </div>
              {index < ACTIVE_STEPS.length - 1 && (
                <span className="hidden h-px w-4 bg-slate-200 sm:inline-block" />
              )}
            </div>
          );
        })}

        {isCancelled && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
            <XCircle className="h-3.5 w-3.5" />
            {t('cancelled')}
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          {t('Read-only status history')}
        </p>
        {sortedHistory.length === 0 ? (
          <p className="text-xs text-slate-500">{t('No status history recorded yet.')}</p>
        ) : (
          <ol className="space-y-2">
            {sortedHistory.map((entry, index) => (
              <li
                key={`${entry.status}-${entry.at || index}`}
                className="flex flex-wrap items-center justify-between gap-2 border-s-2 border-slate-300 ps-3 text-xs"
              >
                <Badge tone={entry.status}>{t(entry.status, statusLabel(entry.status))}</Badge>
                <span className="text-slate-500">{formatDateTime(entry.at)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
