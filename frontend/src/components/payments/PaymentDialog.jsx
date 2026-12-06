import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, CreditCard, KeyRound, Receipt as ReceiptIcon, Wallet } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { bookingApi } from '../../lib/services';
import {
  PAYMENT_IDEMPOTENCY_STORAGE_KEY,
  formatPKR,
  generateIdempotencyKey,
} from '../../lib/constants';
import { useToast } from '../../context/ToastContext';

const readKeys = () => {
  try {
    return JSON.parse(sessionStorage.getItem(PAYMENT_IDEMPOTENCY_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
};

const writeKeys = (keys) => {
  sessionStorage.setItem(PAYMENT_IDEMPOTENCY_STORAGE_KEY, JSON.stringify(keys));
};

/**
 * Booking-specific payment interface using the Sahulat Wallet.
 * The Idempotency-Key is generated once per booking and kept in sessionStorage
 * so retrying a failed payment reuses the exact same key (backend requires it).
 */
export default function PaymentDialog({ open, booking, walletBalance, onClose, onPaid }) {
  const toast = useToast();
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const bookingId = booking?._id || '';
  const amount = Number(booking?.amount || 0);
  const insufficient = walletBalance !== null && walletBalance < amount;

  useEffect(() => {
    if (!open || !bookingId) return;
    const keys = readKeys();
    if (!keys[bookingId]) {
      keys[bookingId] = generateIdempotencyKey('sahulat');
      writeKeys(keys);
    }
    setIdempotencyKey(keys[bookingId]);
    setResult(null);
    setError('');
  }, [open, bookingId]);

  const handleClose = () => {
    if (paying) return;
    onClose();
  };

  const handlePay = useCallback(async () => {
    if (!bookingId || !idempotencyKey || paying) return;
    setPaying(true);
    setError('');
    try {
      const data = await bookingApi.pay(bookingId, idempotencyKey);
      // Payment succeeded: the key must never be reused for a new operation.
      const keys = readKeys();
      delete keys[bookingId];
      writeKeys(keys);
      setResult(data);
      toast.success('Payment completed with Sahulat Wallet');
      onPaid?.(data);
    } catch (err) {
      // Keep the same key: retrying continues the same idempotent operation.
      setError(err.message || 'Payment failed. You can retry safely.');
      toast.error(err.message || 'Payment failed');
    } finally {
      setPaying(false);
    }
  }, [bookingId, idempotencyKey, paying, onPaid, toast]);

  if (!booking) return null;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={result ? 'Payment successful' : 'Confirm wallet payment'}
      description={result ? undefined : 'This simulates an instant Sahulat Wallet payment.'}
      size="md"
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Booking
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-800">
                {booking.trackingNumber || bookingId}
              </p>
              <p className="mt-0.5 text-sm text-slate-600">{booking.serviceName}</p>
              <p className="text-xs text-slate-500">{booking.area}</p>
            </div>
            <Badge tone={booking.status}>{booking.status}</Badge>
          </div>

          <div className="mt-4 flex items-end justify-between border-t border-slate-200 pt-3">
            <div>
              <p className="text-xs text-slate-500">Amount due</p>
              <p className="text-xl font-extrabold text-slate-900">{formatPKR(amount)}</p>
            </div>
            <div className="text-right">
              <p className="flex items-center justify-end gap-1 text-xs text-slate-500">
                <Wallet className="h-3.5 w-3.5" />
                Wallet balance
              </p>
              <p className={`text-sm font-bold ${insufficient ? 'text-rose-600' : 'text-slate-800'}`}>
                {walletBalance === null ? '—' : formatPKR(walletBalance)}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-medium text-slate-600">
            <KeyRound className="h-3.5 w-3.5 text-brand-600" />
            Idempotency-Key
          </span>
          <code className="truncate font-mono text-[11px] font-semibold text-slate-800">
            {idempotencyKey}
          </code>
        </div>

        {insufficient && !result && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Insufficient Sahulat Wallet balance. The server rejected amount calculations are
              authoritative — top-ups are not available in this demo environment.
            </span>
          </div>
        )}

        {error && !result && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {error} The same idempotency key is kept for your retry.
            </span>
          </div>
        )}

        {result?.receipt && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              Paid {formatPKR(result.receipt.amount)}
            </p>
            <dl className="mt-3 grid grid-cols-1 gap-2 text-xs text-emerald-900/90 sm:grid-cols-2">
              <div>
                <dt className="font-semibold uppercase tracking-wide opacity-70">Reference</dt>
                <dd className="font-mono break-all">{result.receipt.paymentId}</dd>
              </div>
              <div>
                <dt className="font-semibold uppercase tracking-wide opacity-70">
                  Balance after payment
                </dt>
                <dd className="font-semibold">
                  {result.balanceAfter === undefined ? '—' : formatPKR(result.balanceAfter)}
                </dd>
              </div>
            </dl>
            {result.replayed && (
              <p className="mt-2 text-xs text-emerald-800">
                The server recognised this as an already processed payment.
              </p>
            )}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2.5 pt-1">
          {result ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Close
              </Button>
              <Link to={`/bookings/${bookingId}/receipt`} onClick={handleClose}>
                <Button>
                  <ReceiptIcon className="h-4 w-4" />
                  View receipt
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleClose} disabled={paying}>
                Cancel
              </Button>
              <Button
                onClick={handlePay}
                loading={paying}
                disabled={paying || insufficient || !amount}
              >
                {!paying && <CreditCard className="h-4 w-4" />}
                {error ? 'Retry payment (same key)' : `Pay ${formatPKR(amount)}`}
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
