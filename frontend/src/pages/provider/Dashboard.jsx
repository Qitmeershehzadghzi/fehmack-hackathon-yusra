import { useLanguage } from '../../context/LanguageContext';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowRight,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileCheck2,
  Plus,
  Wrench,
  XCircle,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Modal from '../../components/ui/Modal';
import { ListSkeleton, StatsSkeleton } from '../../components/ui/Skeleton';
import StatCard from '../../components/common/StatCard';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bookingApi, providerApi, serviceApi } from '../../lib/services';
import {
  ACTIVE_STATUSES,
  SERVICE_CATEGORIES,
  categoryLabel,
  formatPKR,
  statusLabel,
} from '../../lib/constants';
import { formatDateTime } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';
import useReconnectSync from '../../hooks/useReconnectSync';

const STATUS_COPY = {
  verified: {
    icon: BadgeCheck,
    tone: 'bg-emerald-50 text-emerald-600',
    title: 'Verified provider',
    text: 'Your documents were approved. Your services are visible to customers.',
  },
  pending: {
    icon: Clock3,
    tone: 'bg-amber-50 text-amber-600',
    title: 'Application under review',
    text: 'An admin is reviewing your documents. You will be notified once a decision is made.',
  },
  rejected: {
    icon: XCircle,
    tone: 'bg-rose-50 text-rose-600',
    title: 'Application rejected',
    text: 'Update your documents and submit the application again.',
  },
  none: {
    icon: FileCheck2,
    tone: 'bg-slate-100 text-slate-500',
    title: 'Verification required',
    text: 'Submit your documents to appear on the marketplace and receive job requests.',
  },
};

export default function ProviderDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const toast = useToast();
  const [addOpen, setAddOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { name: '', category: SERVICE_CATEGORIES[0].value, price: 1500 },
  });

  const { data, loading, error, reload } = useAsyncData(async () => {
    const [bookings, application, services] = await Promise.all([
      bookingApi.list({ limit: 100 }),
      providerApi.getMyApplication().catch((err) => (err.status === 404 ? null : Promise.reject(err))),
      serviceApi.list({ limit: 100 }),
    ]);
    return {
      bookings: bookings.items || [],
      application,
      services: (services.items || []).filter((service) => service.provider?._id === user?._id),
    };
  }, []);

  useEffect(() => {
    const onUpdate = () => reload();
    window.addEventListener('sahulat:booking-updated', onUpdate);
    window.addEventListener('sahulat:job-new', onUpdate);
    return () => {
      window.removeEventListener('sahulat:booking-updated', onUpdate);
      window.removeEventListener('sahulat:job-new', onUpdate);
    };
  }, [reload]);

  useReconnectSync(reload);

  const bookings = data?.bookings || [];
  const application = data?.application;
  const services = data?.services || [];
  const verification = application?.status || 'none';
  const copy = STATUS_COPY[verification] || STATUS_COPY.none;
  const VerificationIcon = copy.icon;

  const count = (status) => bookings.filter((booking) => booking.status === status).length;
  const activeCount = bookings.filter((booking) => ACTIVE_STATUSES.includes(booking.status)).length;
  const newRequests = bookings.filter((booking) => booking.status === 'requested');

  const addService = async (values) => {
    try {
      await serviceApi.create({
        name: values.name.trim(),
        category: values.category,
        price: Number(values.price),
      });
      toast.success('Service published to the marketplace');
      setAddOpen(false);
      reset({ name: '', category: SERVICE_CATEGORIES[0].value, price: 1500 });
      await reload();
    } catch (err) {
      const fieldError = err.details?.[0]?.message;
      toast.error(fieldError || err.message || 'Could not create the service');
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-base flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">{t("Provider hub")}</p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900">{t("Welcome back,")} {user?.name}</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-500">
            Accept new job requests, move jobs through the lifecycle and keep customers informed in
            real time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/provider/jobs">
            <Button>
              <ClipboardList className="h-4 w-4" />
              {t("Open job queue")}
            </Button>
          </Link>
          <Link to="/provider/onboarding">
            <Button variant="outline">
              <FileCheck2 className="h-4 w-4" />
              {t("Verification")}
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <>
          <StatsSkeleton count={4} />
          <ListSkeleton rows={3} />
        </>
      ) : error ? (
        <ErrorState title="Could not load your provider dashboard" message={error} onRetry={reload} />
      ) : (
        <>
          <div className="card-base flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3">
              <div className={`rounded-xl p-2.5 ${copy.tone}`}>
                <VerificationIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{copy.title}</h3>
                <p className="mt-0.5 max-w-2xl text-sm text-slate-500">
                  {application?.status === 'rejected' && application.reason
                    ? `Admin note: ${application.reason}`
                    : copy.text}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={verification}>{application ? verification : 'Not submitted'}</Badge>
              <Link to="/provider/onboarding">
                <Button size="sm" variant="outline">
                  Manage
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label={t("New requests")}
              value={count('requested')}
              icon={BellRing}
              tone="text-amber-600"
              hint="Waiting for your response"
            />
            <StatCard
              label={t("Active jobs")}
              value={activeCount}
              icon={ClipboardList}
              tone="text-indigo-600"
              hint="Accepted, on the way or in progress"
            />
            <StatCard
              label={t("Completed jobs")}
              value={count('completed')}
              icon={CheckCircle2}
              tone="text-emerald-600"
            />
            <StatCard label={t("Cancelled")} value={count('cancelled')} icon={XCircle} />
          </div>

          <div className="card-base overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="text-sm font-bold text-slate-900">New job requests</h3>
              <Link to="/provider/jobs" className="text-xs font-semibold text-brand-600 hover:underline">
                Job queue →
              </Link>
            </div>

            {newRequests.length === 0 ? (
              <EmptyState
                title="No new requests"
                description="When a customer books one of your services, the request appears here instantly."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {newRequests.slice(0, 5).map((booking) => (
                  <li key={booking._id}>
                    <Link
                      to={`/bookings/${booking._id}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50"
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
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card-base overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Your service listings</h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Customers can only book services you publish here.
                </p>
              </div>
              <Button
                size="sm"
                disabled={verification !== 'verified'}
                onClick={() => setAddOpen(true)}
                title={
                  verification === 'verified'
                    ? 'Publish a new service'
                    : 'Only verified providers can publish services'
                }
              >
                <Plus className="h-4 w-4" />
                Add service
              </Button>
            </div>

            {services.length === 0 ? (
              <EmptyState
                icon={Wrench}
                title="No services published"
                description={
                  verification === 'verified'
                    ? 'Add your first service so customers can book you.'
                    : 'Your services appear here once an admin verifies your application.'
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {services.map((service) => (
                  <li
                    key={service._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{service.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {categoryLabel(service.category)} · Published service
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-bold text-slate-900">{formatPKR(service.price)}</p>
                      <Badge tone="verified">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        {t("Live")}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Publish a service"
        description="Customers see this listing with your verified badge."
      >
        <form onSubmit={handleSubmit(addService)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="serviceName" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Service name <span className="text-rose-500">*</span>
            </label>
            <input
              id="serviceName"
              type="text"
              placeholder="e.g. Split AC installation & service"
              aria-invalid={errors.name ? 'true' : 'false'}
              className={`input-base ${errors.name ? 'border-rose-400' : ''}`}
              {...register('name', {
                required: 'Service name is required',
                minLength: { value: 2, message: 'Use at least 2 characters' },
                maxLength: { value: 100, message: 'Keep it under 100 characters' },
              })}
            />
            {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="serviceCategory" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select id="serviceCategory" className="input-base" {...register('category')}>
                {SERVICE_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="servicePrice" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Price (PKR) <span className="text-rose-500">*</span>
              </label>
              <input
                id="servicePrice"
                type="number"
                min="1"
                max="1000000"
                step="50"
                aria-invalid={errors.price ? 'true' : 'false'}
                className={`input-base ${errors.price ? 'border-rose-400' : ''}`}
                {...register('price', {
                  required: 'Price is required',
                  valueAsNumber: true,
                  min: { value: 1, message: 'Minimum PKR 1' },
                  max: { value: 1000000, message: 'Maximum PKR 1,000,000' },
                })}
              />
              {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price.message}</p>}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Publish service
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
