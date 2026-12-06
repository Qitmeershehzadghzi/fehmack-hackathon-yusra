import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  BadgeCheck,
  Clock3,
  FileText,
  FileUp,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { PageLoader } from '../../components/ui/Spinner';
import { useToast } from '../../context/ToastContext';
import { providerApi } from '../../lib/services';
import { formatDateTime } from '../../lib/format';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];

const STATUS_VIEW = {
  verified: {
    icon: BadgeCheck,
    tone: 'bg-emerald-50 text-emerald-600',
    title: 'Verified provider',
    text: 'Your documents were approved. Your services are published and customers can book you.',
  },
  pending: {
    icon: Clock3,
    tone: 'bg-amber-50 text-amber-600',
    title: 'Application under review',
    text: 'An admin is reviewing your documents. You cannot edit the application until a decision is made.',
  },
  rejected: {
    icon: XCircle,
    tone: 'bg-rose-50 text-rose-600',
    title: 'Application rejected',
    text: 'Review the admin note below, attach an updated document and submit again.',
  },
  none: {
    icon: FileUp,
    tone: 'bg-slate-100 text-slate-500',
    title: 'Verification required',
    text: 'Submit a short description and one supporting document. Only verified providers appear in listings.',
  },
};

export default function ProviderOnboarding() {
  const toast = useToast();
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ defaultValues: { description: '' } });

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await providerApi.getMyApplication();
      setApplication(data);
      reset({ description: data?.description || '' });
    } catch (err) {
      if (err.status === 404) {
        setApplication(null);
      } else {
        setLoadError(err.message || 'Could not load your application');
      }
    } finally {
      setLoading(false);
    }
  }, [reset]);

  useEffect(() => {
    load();
  }, [load]);

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      toast.error('Upload a PDF, PNG or JPEG document');
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      toast.error('The document must be 5 MB or smaller');
      return;
    }
    setFile(selected);
  };

  const onSubmit = async (values) => {
    if (!file) {
      toast.error('Attach a verification document before submitting');
      return;
    }
    setSubmitting(true);
    setProgress(0);
    try {
      const saved = await providerApi.submitApplication(
        { description: values.description.trim(), file },
        (event) => {
          if (event.total) setProgress(Math.round((event.loaded * 100) / event.total));
        }
      );
      setApplication(saved);
      setFile(null);
      setProgress(100);
      toast.success(
        application?.status === 'rejected'
          ? 'Application re-submitted for review'
          : 'Application submitted for admin review'
      );
    } catch (err) {
      const fieldError = err.details?.[0]?.message;
      toast.error(fieldError || err.message || 'Could not submit the application');
      setProgress(0);
    } finally {
      setSubmitting(false);
    }
  };

  const openDocument = async () => {
    if (!application?._id) return;
    setDownloading(true);
    try {
      const blob = await providerApi.downloadDocument(application._id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener');
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (err) {
      toast.error(err.message || 'Could not open the document');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <PageLoader label="Loading your application..." />;

  if (loadError) {
    return <ErrorState title="Could not load your application" message={loadError} onRetry={load} />;
  }

  const status = application?.status || 'none';
  const view = STATUS_VIEW[status];
  const StatusIcon = view.icon;
  const canSubmit = status === 'none' || status === 'rejected';

  return (
    <div className="space-y-6">
      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-start gap-3">
          <div className={`rounded-xl p-2.5 ${view.tone}`}>
            <StatusIcon className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">{view.title}</h2>
            <p className="mt-0.5 max-w-2xl text-sm text-slate-500">{view.text}</p>
            {status === 'rejected' && application?.reason && (
              <p className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                Admin note: {application.reason}
              </p>
            )}
            {application?.reviewedAt && (
              <p className="mt-2 text-xs text-slate-400">
                Reviewed {formatDateTime(application.reviewedAt)}
              </p>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status}>{status === 'none' ? 'Not submitted' : status}</Badge>
          <Button variant="outline" size="sm" onClick={load}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {application && (
        <div className="card-base flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">Submitted document</p>
              <p className="text-xs text-slate-500">
                Stored privately; only you and admins can open it.
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" loading={downloading} onClick={openDocument}>
            View document
          </Button>
        </div>
      )}

      {canSubmit && (
        <form onSubmit={handleSubmit(onSubmit)} className="card-base space-y-5 p-6" noValidate>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {status === 'rejected' ? 'Update your application' : 'Submit your application'}
            </h3>
            <p className="text-xs text-slate-500">
              Describe your service experience and attach one supporting document (CNIC, licence or
              certificate).
            </p>
          </div>

          <div>
            <label htmlFor="description" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Service &amp; experience summary <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="description"
              rows={5}
              placeholder="e.g. Certified electrician with 6 years of residential experience in Gulshan-e-Iqbal. Services: wiring, UPS installation, fan repair."
              aria-invalid={errors.description ? 'true' : 'false'}
              className={`input-base resize-none ${errors.description ? 'border-rose-400' : ''}`}
              {...register('description', {
                required: 'A short description is required',
                minLength: { value: 20, message: 'Write at least 20 characters' },
                maxLength: { value: 1000, message: 'Maximum 1000 characters' },
              })}
            />
            {errors.description && (
              <p className="mt-1 text-xs font-medium text-rose-600">{errors.description.message}</p>
            )}
          </div>

          <fieldset className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <legend className="px-1 text-xs font-semibold text-slate-700">
              Verification document <span className="text-rose-500">*</span>
            </legend>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs text-slate-500">PDF, PNG or JPEG · maximum 5 MB.</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Uploaded as multipart/form-data to <code>POST /providers/applications</code>.
                </p>
              </div>
              <label
                htmlFor="document"
                className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <FileUp className="h-4 w-4" />
                Select document
              </label>
              <input
                id="document"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFile}
                className="sr-only"
              />
            </div>

            {file ? (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-brand-600" />
                  <span className="truncate text-xs font-medium text-slate-700">{file.name}</span>
                  <span className="shrink-0 text-[11px] text-slate-400">
                    {(file.size / 1024).toFixed(0)} KB
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setProgress(0);
                  }}
                  className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Remove selected document"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-500">No document selected yet.</p>
            )}

            {(submitting || (progress > 0 && progress < 100)) && (
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Uploading document…</span>
                  <span className="font-semibold text-slate-700">{progress}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${progress}%` }}
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  />
                </div>
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="flex items-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admins verify documents before a provider goes live.
            </p>
            <Button type="submit" loading={submitting}>
              {!submitting && <FileUp className="h-4 w-4" />}
              {status === 'rejected' ? 'Re-submit application' : 'Submit application'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
