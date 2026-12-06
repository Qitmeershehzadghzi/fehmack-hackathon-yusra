import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CreditCard,
  Info,
  Receipt as ReceiptIcon,
  RefreshCw,
  Wallet as WalletIcon,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { ListSkeleton, StatsSkeleton } from '../../components/ui/Skeleton';
import PaymentDialog from '../../components/payments/PaymentDialog';
import { bookingApi, walletApi } from '../../lib/services';
import { formatPKR, statusLabel } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';

export default function Wallet() {
  const [payTarget, setPayTarget] = useState(null);

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [wallet, completed] = await Promise.all([
      walletApi.get(),
      bookingApi.list({ status: 'completed', limit: 50 }),
    ]);
    return {
      wallet,
      unpaid: (completed.items || []).filter((booking) => !booking.isPaid),
    };
  }, []);

  const wallet = data?.wallet;
  const unpaid = data?.unpaid || [];
  const transactions = wallet?.transactions || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card-base bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Sahulat Wallet balance
            </p>
            <WalletIcon className="h-5 w-5 text-teal-400" />
          </div>
          <p className="mt-5 text-3xl font-extrabold tracking-tight">
            {wallet ? formatPKR(wallet.balance) : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Authoritative balance returned by the API — never calculated in the browser.
          </p>
          <Button
            size="sm"
            variant="outline"
            className="mt-5 border-white/20 bg-white/10 text-white hover:bg-white/20"
            onClick={reload}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh balance
          </Button>
        </div>

        <div className="card-base p-6 lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Pay for a completed booking</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Wallet payments are accepted only after the provider completes the job. Every attempt
                keeps one idempotency key, so retries cannot double-charge.
              </p>
            </div>
            <Badge tone={wallet ? 'active' : 'neutral'}>
              {wallet ? wallet.currency || 'PKR' : 'PKR'}
            </Badge>
          </div>

          <div className="mt-5">
            {loading ? (
              <ListSkeleton rows={2} />
            ) : error ? (
              <ErrorState title="Could not load the wallet" message={error} onRetry={reload} />
            ) : unpaid.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">Nothing due right now</p>
                <p className="mt-1 text-xs text-slate-500">
                  Completed bookings that still need payment will appear here. You can review all
                  payments in the ledger below.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {unpaid.map((booking) => (
                  <li
                    key={booking._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-700">
                          {booking.trackingNumber}
                        </span>
                        <Badge tone={booking.status}>{statusLabel(booking.status)}</Badge>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-slate-900">{booking.serviceName}</p>
                      <p className="text-xs text-slate-500">
                        {booking.area} · {formatDateTime(booking.scheduledAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-bold text-slate-900">{formatPKR(booking.amount)}</p>
                      <Button size="sm" onClick={() => setPayTarget(booking)}>
                        <CreditCard className="h-3.5 w-3.5" />
                        Pay
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="card-base overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Payment ledger</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Latest wallet payments for your bookings.
            </p>
          </div>
          <Badge tone="neutral">{transactions.length} payments</Badge>
        </div>

        {loading ? (
          <div className="p-5">
            <StatsSkeleton count={3} />
          </div>
        ) : transactions.length === 0 ? (
          <EmptyState
            icon={ReceiptIcon}
            title="No wallet payments yet"
            description="Once you pay for a completed booking, its receipt reference appears here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3">Type</th>
                  <th scope="col" className="px-5 py-3">Booking</th>
                  <th scope="col" className="px-5 py-3">Payment reference</th>
                  <th scope="col" className="px-5 py-3">Date</th>
                  <th scope="col" className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((transaction) => (
                  <tr key={transaction._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <Badge tone="paid">
                        <ArrowUpRight className="h-3 w-3" />
                        Debit
                      </Badge>
                    </td>
                    <td className="px-5 py-3">
                      {transaction.bookingId ? (
                        <Link
                          to={`/bookings/${transaction.bookingId}/receipt`}
                          className="font-mono text-xs font-semibold text-brand-600 hover:underline"
                        >
                          {transaction.trackingNumber || transaction.bookingId}
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{transaction._id}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">
                      {formatDateTime(transaction.createdAt)}
                    </td>
                    <td className="px-5 py-3 text-right font-bold text-slate-900">
                      {formatPKR(transaction.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="flex items-start gap-2 text-xs text-slate-500">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        This is a simulated wallet for the FEMHACK 2026 demo. Balance top-ups are not part of the
        API; the server seeds the starting balance.
      </p>

      <PaymentDialog
        open={Boolean(payTarget)}
        booking={payTarget}
        walletBalance={wallet?.balance ?? null}
        onClose={() => setPayTarget(null)}
        onPaid={() => reload()}
      />
    </div>
  );
}
