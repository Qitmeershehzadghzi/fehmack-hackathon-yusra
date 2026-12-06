import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Check, FileText, RefreshCw, X } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Skeleton';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import { useToast } from '../../context/ToastContext';
import { providerApi } from '../../lib/services';
import { formatDateTime } from '../../lib/format';

const PAGE_SIZE = 10;
const FILTERS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
];

export default function AdminProviders() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [remarks, setRemarks] = useState({});
  const [confirmAction, setConfirmAction] = useState(null);
  const [acting, setActing] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await providerApi.listApplications({
        ...(statusFilter && { status: statusFilter }),
        page,
        limit: PAGE_SIZE,
      });
      setApplications(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message || 'Could not load provider applications');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    load();
  }, [load]);

  const review = async () => {
    if (!confirmAction) return;
    const { application, decision } = confirmAction;
    setActing(true);
    try {
      await providerApi.reviewApplication(application._id, {
        status: decision,
        ...(decision === 'rejected' && remarks[application._id]?.trim()
          ? { reason: remarks[application._id].trim() }
          : {}),
      });
      toast.success(
        decision === 'verified'
          ? `${application.provider?.name || 'Provider'} verified`
          : `${application.provider?.name || 'Provider'} rejected`
      );
      setConfirmAction(null);
      await load();
    } catch (err) {
      toast.error(err.message || 'Could not review this application');
    } finally {
      setActing(false);
    }
  };

  const openDocument = async (applicationId) => {
    setDownloadingId(applicationId);
    try {
      const blob = await providerApi.downloadDocument(applicationId);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (err) {
      toast.error(err.message || 'Could not open the document');
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => {
                setStatusFilter(filter.value);
                setPage(1);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold capitalize transition ${
                statusFilter === filter.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {loading ? (
        <ListSkeleton rows={4} />
      ) : error ? (
        <ErrorState title="Could not load applications" message={error} onRetry={load} />
      ) : applications.length === 0 ? (
        <EmptyState
          title="No provider applications"
          description={
            statusFilter
              ? 'No applications match this status filter.'
              : 'Provider applications appear here once a provider submits documents.'
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {applications.map((application) => {
              const status = application.status;
              const name = application.provider?.name || 'Provider';
              return (
                <div key={application._id} className="card-base p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{name}</h3>
                        <Badge tone={status}>{status}</Badge>
                        {status === 'verified' && (
                          <Badge tone="verified">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Verified
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {application.provider?.email}
                        {application.provider?.isActive === false && ' · account deactivated'}
                      </p>
                      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                        {application.description}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-400">
                        Submitted {formatDateTime(application.createdAt)}
                        {application.reviewedAt &&
                          ` · Reviewed ${formatDateTime(application.reviewedAt)}`}
                      </p>
                      {application.reason && (
                        <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                          Reason: {application.reason}
                        </p>
                      )}
                    </div>

                    {application.hasDocument && (
                      <Button
                        size="sm"
                        variant="outline"
                        loading={downloadingId === application._id}
                        onClick={() => openDocument(application._id)}
                      >
                        <FileText className="h-4 w-4" />
                        View document
                      </Button>
                    )}
                  </div>

                  {status === 'pending' && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        placeholder="Optional remark (required when rejecting)…"
                        value={remarks[application._id] ?? ''}
                        onChange={(event) =>
                          setRemarks((map) => ({ ...map, [application._id]: event.target.value }))
                        }
                        maxLength={500}
                        className="input-base flex-1"
                        aria-label={`Review remark for ${name}`}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => setConfirmAction({ application, decision: 'verified' })}
                        >
                          <Check className="h-4 w-4" />
                          Verify
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => setConfirmAction({ application, decision: 'rejected' })}
                        >
                          <X className="h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {pagination && pagination.pages > 1 && (
            <div className="card-base overflow-hidden">
              <Pagination pagination={pagination} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.decision === 'verified'
            ? 'Verify this provider?'
            : 'Reject this application?'
        }
        description={
          confirmAction?.decision === 'verified'
            ? `${confirmAction?.application?.provider?.name || 'This provider'} will be marked verified and their services will appear to customers.`
            : `${confirmAction?.application?.provider?.name || 'This provider'} will be rejected and can submit an updated application. ${
                remarks[confirmAction?.application?._id]?.trim()
                  ? ''
                  : 'No remark was entered.'
              }`
        }
        confirmLabel={confirmAction?.decision === 'verified' ? 'Verify provider' : 'Reject application'}
        tone={confirmAction?.decision === 'verified' ? 'primary' : 'danger'}
        loading={acting}
        onClose={() => setConfirmAction(null)}
        onConfirm={review}
      />
    </div>
  );
}
