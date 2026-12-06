import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, RefreshCw, Search } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import { useToast } from '../../context/ToastContext';
import { bookingApi } from '../../lib/services';
import {
  BOOKING_STATUSES,
  SERVICE_AREAS,
  SERVICE_CATEGORIES,
  categoryLabel,
  formatPKR,
  statusLabel,
} from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

const PAGE_SIZE = 10;

const buildFilters = ({ search, status, category, area }) => ({
  ...(search.trim() && { search: search.trim() }),
  ...(status && { status }),
  ...(category && { category }),
  ...(area && { area }),
});

export default function AdminBookings() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', status: '', category: '', area: '' });
  const [applied, setApplied] = useState(filters);
  const [page, setPage] = useState(1);
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookingApi.listAdmin({ ...buildFilters(applied), page, limit: PAGE_SIZE });
      setBookings(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load bookings');
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const data = await bookingApi.listAdmin({ ...buildFilters(applied), limit: 100 });
      const rows = data.items || [];
      if (rows.length === 0) {
        toast.info('No bookings to export for these filters');
        return;
      }
      const headers = [
        'Tracking Number',
        'Service',
        'Category',
        'Area',
        'Status',
        'Scheduled At',
        'Amount (PKR)',
        'Paid',
      ];
      const csv = [
        headers,
        ...rows.map((booking) => [
          booking.trackingNumber,
          booking.serviceName,
          categoryLabel(booking.category),
          booking.area,
          statusLabel(booking.status),
          new Date(booking.scheduledAt).toISOString(),
          booking.amount,
          booking.isPaid ? 'Yes' : 'No',
        ]),
      ]
        .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `sahulat-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${rows.length} bookings`);
    } catch (err) {
      toast.error(err.message || 'Could not export bookings');
    } finally {
      setExporting(false);
    }
  };

  const applyFilters = (event) => {
    event.preventDefault();
    setPage(1);
    setApplied(filters);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-base font-bold text-slate-900">All bookings</h2>
          <p className="text-xs text-slate-500">
            Search by tracking number, service or area. Pagination follows the API.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={loadBookings}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={exportCsv}
            loading={exporting}
            disabled={exporting}
            title="Exports up to 100 matching bookings"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / PDF
          </Button>
        </div>
      </div>

      <form onSubmit={applyFilters} className="card-base p-4 print:hidden">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={filters.search}
              onChange={(event) => setFilters({ ...filters, search: event.target.value })}
              placeholder="Tracking #, service or area…"
              className="input-base pl-9"
              aria-label="Search bookings"
            />
          </div>

          <select
            value={filters.status}
            onChange={(event) => setFilters({ ...filters, status: event.target.value })}
            className="input-base"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {BOOKING_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>

          <select
            value={filters.category}
            onChange={(event) => setFilters({ ...filters, category: event.target.value })}
            className="input-base"
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {SERVICE_CATEGORIES.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={filters.area}
              onChange={(event) => setFilters({ ...filters, area: event.target.value })}
              className="input-base"
              aria-label="Filter by area"
            >
              <option value="">All areas</option>
              {SERVICE_AREAS.map((area) => (
                <option key={area.value} value={area.value}>
                  {area.label}
                </option>
              ))}
            </select>
            <Button type="submit" size="md">
              Apply
            </Button>
          </div>
        </div>

        {Object.values(applied).some(Boolean) && (
          <button
            type="button"
            onClick={() => {
              const cleared = { search: '', status: '', category: '', area: '' };
              setFilters(cleared);
              setApplied(cleared);
              setPage(1);
            }}
            className="mt-3 text-xs font-semibold text-brand-600 hover:underline"
          >
            Clear filters
          </button>
        )}
      </form>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : error ? (
        <ErrorState title="Could not load bookings" message={error} onRetry={loadBookings} />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings match your filters"
          description="Try clearing the search or choosing a different status."
        />
      ) : (
        <>
          <div className="card-base overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="px-4 py-3">Tracking #</th>
                    <th scope="col" className="px-4 py-3">Service</th>
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Area</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3">Payment</th>
                    <th scope="col" className="px-4 py-3">Scheduled</th>
                    <th scope="col" className="px-4 py-3 text-right">Amount</th>
                    <th scope="col" className="px-4 py-3 text-right print:hidden">Open</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                        {booking.trackingNumber}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">{booking.serviceName}</td>
                      <td className="px-4 py-3">
                        <Badge tone={booking.category}>{categoryLabel(booking.category)}</Badge>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-slate-600">{booking.area}</td>
                      <td className="px-4 py-3">
                        <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={booking.isPaid ? 'paid' : 'unpaid'}>
                          {booking.isPaid ? 'Paid' : 'Unpaid'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(booking.scheduledAt)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-900">
                        {formatPKR(booking.amount)}
                      </td>
                      <td className="px-4 py-3 text-right print:hidden">
                        <Link
                          to={`/bookings/${booking._id}`}
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination && pagination.pages > 1 && (
              <Pagination pagination={pagination} onPageChange={setPage} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
