import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, Printer, QrCode, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { PageLoader } from '../../components/ui/Spinner';
import { bookingApi } from '../../lib/services';
import { categoryLabel, formatPKR } from '../../lib/constants';
import { formatDateTime } from '../../lib/format';

export default function Receipt() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setReceipt(await bookingApi.getReceipt(id));
    } catch (err) {
      setStatus(err.status || null);
      setError(err.message || 'Could not load this receipt');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <PageLoader label="Loading receipt..." />;

  if (error || !receipt) {
    const notFound = status === 404;
    return (
      <>
        <ErrorState
          title={notFound ? 'No receipt for this booking yet' : 'Could not load the receipt'}
          message={
            notFound
              ? 'A receipt exists only after the Sahulat Wallet payment succeeds. Pay a completed booking first.'
              : error
          }
          onRetry={load}
        />
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <Link to="/bookings">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to bookings
            </Button>
          </Link>
          <Link to="/wallet">
            <Button>
              <CreditCard className="h-4 w-4" />
              Go to wallet
            </Button>
          </Link>
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <Link to={`/bookings/${id}`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4" />
            Back to booking
          </Button>
        </Link>
        <Button size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Print / Save PDF
        </Button>
      </div>

      <div className="card-base p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <ShieldCheck className="h-5 w-5 text-teal-400" />
              </div>
              <span className="text-lg font-extrabold text-slate-900">Sahulat receipt</span>
            </div>
            <p className="mt-2 font-mono text-sm font-bold text-slate-700">
              Tracking: {receipt.trackingNumber}
            </p>
            <p className="text-xs text-slate-500">Paid at {formatDateTime(receipt.paidAt)}</p>
          </div>
          <Badge tone="paid">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Paid
          </Badge>
        </div>

        <dl className="mt-6 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">Service</dt>
            <dd className="mt-1 font-bold text-slate-900">{receipt.serviceName}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Category &amp; area
            </dt>
            <dd className="mt-1 font-medium text-slate-700">
              {categoryLabel(receipt.category)} · {receipt.area}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Scheduled slot
            </dt>
            <dd className="mt-1 font-medium text-slate-700">{formatDateTime(receipt.scheduledAt)}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Payment method
            </dt>
            <dd className="mt-1 font-medium text-slate-700">Sahulat Wallet (simulated)</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Payment reference
            </dt>
            <dd className="mt-1 break-all font-mono text-xs text-slate-600">{receipt.paymentId}</dd>
          </div>

          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Booking reference
            </dt>
            <dd className="mt-1 break-all font-mono text-xs text-slate-600">{receipt.bookingId}</dd>
          </div>
        </dl>

        <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-900 px-5 py-4 text-white">
          <span className="text-sm font-medium text-slate-300">
            Total paid ({receipt.currency || 'PKR'})
          </span>
          <span className="text-2xl font-extrabold">{formatPKR(receipt.amount)}</span>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 rounded-xl border border-slate-200 p-4 text-center sm:flex-row sm:text-left">
          <span className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
            <QRCodeSVG
              value={`${window.location.origin}/track?tracking=${encodeURIComponent(receipt.trackingNumber)}`}
              size={96}
              level="M"
              title={`Track booking ${receipt.trackingNumber}`}
            />
          </span>
          <div>
            <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-slate-900 sm:justify-start">
              <QrCode className="h-4 w-4 text-brand-600" />
              Scan to follow this booking
            </p>
            <p className="mt-1 text-xs text-slate-500">
              The QR code opens the public tracking page for this tracking number. It contains no
              address, contact or payment details.
            </p>
            <Link
              to={`/track?tracking=${encodeURIComponent(receipt.trackingNumber)}`}
              className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:underline"
            >
              Open tracking page
            </Link>
          </div>
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          This receipt is generated from the payment record stored by the Sahulat API.
        </p>
      </div>
    </div>
  );
}
