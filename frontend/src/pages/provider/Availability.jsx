import { useEffect, useState } from 'react';
import { CalendarClock, Info, RefreshCw, Save } from 'lucide-react';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { PageLoader } from '../../components/ui/Spinner';
import { useToast } from '../../context/ToastContext';
import { availabilityApi } from '../../lib/services';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/**
 * Slots are stored by PUT /providers/availability as { Day: ["09:00 - 12:00"] }.
 * The API returns advisory conflicts for active bookings that fall on a day
 * with no saved slot; it does not block saving.
 */
export default function ProviderAvailability() {
  const toast = useToast();
  const [days, setDays] = useState({});
  const [conflicts, setConflicts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await availabilityApi.get();
      const stored = data.availability || {};
      setDays(
        DAYS.reduce((map, day) => {
          map[day] = (stored[day] || []).join(', ');
          return map;
        }, {})
      );
      setConflicts([]);
    } catch (err) {
      setError(err.message || 'Could not load your availability');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const availability = DAYS.reduce((map, day) => {
        const slots = (days[day] || '')
          .split(',')
          .map((slot) => slot.trim())
          .filter(Boolean);
        if (slots.length) map[day] = slots;
        return map;
      }, {});
      const data = await availabilityApi.save(availability);
      setConflicts(data.conflicts || []);
      toast.success('Availability saved');
    } catch (err) {
      toast.error(err.message || 'Could not save availability');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader label="Loading availability..." />;

  if (error) {
    return <ErrorState title="Availability unavailable" message={error} onRetry={load} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">Weekly availability</h1>
        <p className="mt-1 text-sm text-slate-600">
          Publish the time windows when you accept jobs. Slots are informational for customers; the
          API flags active bookings that fall outside your saved days.
        </p>
      </div>

      <form onSubmit={save} className="card-base p-5 sm:p-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <CalendarClock className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-bold text-slate-900">Working hours</h2>
        </div>

        <div className="mt-4 space-y-3">
          {DAYS.map((day) => (
            <div key={day} className="grid grid-cols-1 items-center gap-1.5 sm:grid-cols-3 sm:gap-3">
              <label htmlFor={`day-${day}`} className="text-sm font-semibold text-slate-700">
                {day}
              </label>
              <input
                id={`day-${day}`}
                value={days[day] || ''}
                onChange={(event) => setDays((current) => ({ ...current, [day]: event.target.value }))}
                placeholder="e.g. 09:00 - 12:00, 14:00 - 18:00"
                className="input-base sm:col-span-2"
              />
            </div>
          ))}
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
          Separate multiple windows with commas. Leave a day empty if you do not work that day.
        </p>

        <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={load} disabled={saving}>
            <RefreshCw className="h-3.5 w-3.5" />
            Reload
          </Button>
          <Button type="submit" size="sm" loading={saving}>
            {!saving && <Save className="h-3.5 w-3.5" />}
            Save availability
          </Button>
        </div>
      </form>

      {conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-bold text-amber-900">Active bookings flagged</p>
          <ul className="mt-2 space-y-1 text-xs text-amber-800">
            {conflicts.map((conflict) => (
              <li key={`${conflict.trackingNumber}-${conflict.day}`}>
                {conflict.message} ({conflict.trackingNumber})
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
