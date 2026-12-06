import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Clock, MapPin } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import BookingStatusTimeline from './BookingStatusTimeline';
import { categoryLabel, formatPKR, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

export default function BookingCard({ booking, actions, showProvider = true, showCustomerNote }) {
  const [open, setOpen] = useState(false);
  const isPaid = Boolean(booking.isPaid);

  return (
    <article className="card-base p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
              {booking.trackingNumber}
            </span>
            <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
            <Badge tone={booking.category}>{categoryLabel(booking.category)}</Badge>
            {booking.isPaid !== undefined && (
              <Badge tone={isPaid ? 'paid' : 'unpaid'}>{isPaid ? 'Paid' : 'Unpaid'}</Badge>
            )}
          </div>

          <h3 className="mt-2 text-base font-bold text-slate-900">{booking.serviceName}</h3>

          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {booking.area || '—'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDateTime(booking.scheduledAt)}
            </span>
            {showProvider && booking.provider?.name && (
              <span>Provider: {booking.provider.name}</span>
            )}
          </div>

          <p className="mt-1 line-clamp-1 text-xs text-slate-500">{booking.address}</p>
          {showCustomerNote && <p className="mt-1 text-xs text-slate-400">{showCustomerNote}</p>}
        </div>

        <div className="flex flex-col items-end gap-2">
          <p className="text-lg font-extrabold text-slate-900">{formatPKR(booking.amount)}</p>
          <div className="flex flex-wrap justify-end gap-2">
            {actions}
            <Link to={`/bookings/${booking._id}`}>
              <Button size="sm" variant="ghost">
                Details
              </Button>
            </Link>
            <Button size="sm" variant="ghost" onClick={() => setOpen((value) => !value)}>
              {open ? (
                <>
                  Hide history <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  History <ChevronDown className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {open && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <BookingStatusTimeline status={booking.status} history={booking.history || []} />
        </div>
      )}
    </article>
  );
}
