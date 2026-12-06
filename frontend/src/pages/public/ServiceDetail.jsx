import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { PageLoader } from '../../components/ui/Spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bookingApi, serviceApi } from '../../lib/services';
import {
  SERVICE_AREAS,
  TIME_SLOTS,
  buildScheduledAt,
  categoryLabel,
  formatPKR,
  statusLabel,
} from '../../lib/constants';
import useAsyncData from '../../hooks/useAsyncData';

const today = () => new Date().toISOString().slice(0, 10);

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, isCustomer, user } = useAuth();
  const toast = useToast();

  const { data: service, loading, error, reload } = useAsyncData(
    () => serviceApi.getById(id),
    [id]
  );
  const { data: reviewData } = useAsyncData(() => serviceApi.reviews(id), [id]);
  const [createdBooking, setCreatedBooking] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { date: today(), time: '09:00', area: SERVICE_AREAS[0].value, address: '' },
  });

  const selectedTime = watch('time');

  const onSubmit = async (values) => {
    const scheduledAt = buildScheduledAt(values.date, values.time);
    try {
      const booking = await bookingApi.create({
        serviceId: service._id,
        area: values.area,
        address: values.address.trim(),
        scheduledAt,
      });
      setCreatedBooking(booking);
      toast.success(`Booking created — tracking number ${booking.trackingNumber}`);
    } catch (err) {
      toast.error(err.message || 'Could not create the booking');
    }
  };

  if (loading) return <PageLoader label="Loading service..." />;

  if (error || !service) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <ErrorState
          title={error?.toLowerCase().includes('not found') ? 'Service not found' : 'Could not load service'}
          message={error || 'This service is no longer listed.'}
          onRetry={reload}
        />
        <div className="mt-5 text-center">
          <Link to="/services" className="text-sm font-semibold text-brand-600 hover:underline">
            ← Back to all services
          </Link>
        </div>
      </div>
    );
  }

  const provider = service.provider || {};

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        All services
      </Link>

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="card-base p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={service.category}>{categoryLabel(service.category)}</Badge>
              {service.providerVerified && (
                <Badge tone="verified">
                  <BadgeCheck className="h-3.5 w-3.5" />
                  Verified provider
                </Badge>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {service.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" />
                Karachi service area
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-slate-400" />
                Admin-reviewed provider
              </span>
            </div>

            <div className="mt-6 rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Price set by provider
              </p>
              <p className="mt-1 text-3xl font-extrabold text-slate-900">{formatPKR(service.price)}</p>
              <p className="mt-1 text-xs text-slate-500">
                The booking amount is confirmed by the server when the booking is created.
              </p>
            </div>

            <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-slate-200 p-4 text-sm text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <p>
                Sahulat lists the service name, category and price supplied by the provider. Ask any
                job-specific questions in person before the visit.
              </p>
            </div>
          </div>

          {provider._id && (
            <Link
              to={`/providers/${provider._id}`}
              className="card-base mt-4 flex items-center justify-between gap-4 p-5 transition hover:border-brand-200 hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-brand-600 text-sm font-bold text-white">
                  <UserRound className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">{provider.name || 'Provider'}</p>
                  <p className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified provider profile
                  </p>
                </div>
              </div>
              <span className="text-sm font-semibold text-brand-600">View profile →</span>
            </Link>
          )}

          <div className="card-base mt-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">Customer reviews</h2>
              {reviewData?.count > 0 && (
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  {reviewData.averageRating.toFixed(1)}
                  <span className="font-medium text-slate-400">({reviewData.count})</span>
                </span>
              )}
            </div>

            {!reviewData ? (
              <p className="mt-2 text-xs text-slate-500">Loading reviews…</p>
            ) : reviewData.count === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                No reviews yet. Customers can review this service after a completed booking.
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {reviewData.reviews.slice(0, 5).map((review) => (
                  <li key={review._id} className="border-t border-slate-100 pt-4 first:border-0 first:pt-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-800">
                        {review.customer?.name || 'Sahulat customer'}
                      </p>
                      <div className="flex items-center gap-0.5" aria-label={`${review.rating} out of 5`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-3.5 w-3.5 ${
                              star <= review.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'fill-transparent text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="mt-1 text-sm text-slate-600">{review.comment}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="card-base p-6 lg:sticky lg:top-24">
            {createdBooking ? (
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Booking confirmed</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    The server generated this tracking number. Save it to follow the job.
                  </p>
                  <p className="mt-3 rounded-lg bg-slate-100 px-3 py-2 font-mono text-lg font-extrabold text-slate-900">
                    {createdBooking.trackingNumber}
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500">
                    Status: <Badge tone={createdBooking.status}>{statusLabel(createdBooking.status)}</Badge>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Button onClick={() => navigate(`/bookings/${createdBooking._id}`)}>
                    View booking details
                  </Button>
                  <Button variant="outline" onClick={() => setCreatedBooking(null)}>
                    Book another slot
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-base font-bold text-slate-900">Book this service</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Choose a future slot and enter the address where the provider should arrive.
                </p>

                {!isAuthenticated ? (
                  <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
                    <p className="text-sm text-slate-600">
                      Sign in with a customer account to create a booking.
                    </p>
                    <Button className="w-full" onClick={() => navigate('/login', { state: { from: `/services/${id}` } })}>
                      Sign in to book
                    </Button>
                    <Link to="/register" className="block text-xs font-semibold text-brand-600 hover:underline">
                      Create a customer account
                    </Link>
                  </div>
                ) : !isCustomer ? (
                  <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    You are signed in as <strong className="capitalize">{user?.role}</strong>. Bookings
                    can only be created from a customer account.
                  </div>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="date" className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                          <CalendarDays className="h-3.5 w-3.5" />
                          Date <span className="text-rose-500">*</span>
                        </label>
                        <input
                          id="date"
                          type="date"
                          min={today()}
                          className={`input-base ${errors.date ? 'border-rose-400' : ''}`}
                          {...register('date', {
                            required: 'Choose a date',
                            validate: (value) => {
                              const at = new Date(buildScheduledAt(value, watch('time')));
                              return at > new Date() || 'Choose a future date and slot';
                            },
                          })}
                        />
                        {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date.message}</p>}
                      </div>

                      <div>
                        <label htmlFor="time" className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-slate-700">
                          <Clock className="h-3.5 w-3.5" />
                          Time slot <span className="text-rose-500">*</span>
                        </label>
                        <select id="time" className="input-base" {...register('time', { required: true })}>
                          {TIME_SLOTS.map((slot) => (
                            <option key={slot.value} value={slot.value}>
                              {slot.label}
                            </option>
                          ))}
                        </select>
                        {selectedTime && (
                          <p className="mt-1 text-[11px] text-slate-400">Arrival window in Pakistan time.</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="area" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Service area <span className="text-rose-500">*</span>
                      </label>
                      <select id="area" className="input-base" {...register('area', { required: true })}>
                        {SERVICE_AREAS.map((area) => (
                          <option key={area.value} value={area.value}>
                            {area.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="address" className="mb-1.5 block text-xs font-semibold text-slate-700">
                        Complete address <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        id="address"
                        rows={3}
                        placeholder="House / flat, block, street and any landmark"
                        className={`input-base resize-none ${errors.address ? 'border-rose-400' : ''}`}
                        {...register('address', {
                          required: 'Address is required',
                          minLength: { value: 5, message: 'Add a more complete address' },
                          maxLength: { value: 300, message: 'Address must be under 300 characters' },
                        })}
                      />
                      {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address.message}</p>}
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-slate-400">Amount</p>
                        <p className="text-lg font-extrabold text-slate-900">{formatPKR(service.price)}</p>
                      </div>
                      <Button type="submit" loading={isSubmitting}>
                        {!isSubmitting && <CreditCard className="h-4 w-4" />}
                        Confirm booking
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
