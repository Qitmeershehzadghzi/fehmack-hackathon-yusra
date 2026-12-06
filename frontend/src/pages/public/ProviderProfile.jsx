import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, ShieldCheck } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import ErrorState from '../../components/ui/ErrorState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import ServiceCard from '../../components/public/ServiceCard';
import { serviceApi } from '../../lib/services';
import { categoryLabel } from '../../lib/constants';
import { initials } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';

export default function ProviderProfile() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsyncData(() => serviceApi.list({ limit: 100 }), [id]);

  const services = (data?.items || []).filter((service) => service.provider?._id === id);
  const provider = services[0]?.provider;
  const categories = Array.from(new Set(services.map((service) => service.category)));

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <Link
        to="/providers"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        All providers
      </Link>

      {loading ? (
        <div className="mt-6">
          <CardGridSkeleton count={3} />
        </div>
      ) : error ? (
        <div className="mt-6">
          <ErrorState title="Could not load provider" message={error} onRetry={reload} />
        </div>
      ) : !provider ? (
        <div className="mt-6">
          <ErrorState
            title="Provider not found"
            message="This provider has no published services, or the profile link is incorrect."
          />
          <div className="mt-5 text-center">
            <Link to="/services" className="text-sm font-semibold text-brand-600 hover:underline">
              Browse all services →
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="card-base mt-6 flex flex-wrap items-center justify-between gap-5 p-6">
            <div className="flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-brand-600 text-xl font-bold text-white">
                {initials(provider.name)}
              </span>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {provider.name}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge tone="verified">
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified provider
                  </Badge>
                  {categories.map((category) => (
                    <Badge key={category} tone={category}>
                      {categoryLabel(category)}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <p className="flex max-w-sm items-start gap-2 text-xs text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              Identity and supporting documents were reviewed by a Sahulat admin. Contact details are
              shared after a booking is accepted.
            </p>
          </div>

          <h2 className="mt-8 text-lg font-bold text-slate-900">
            Services by {provider.name}
            <span className="ml-2 text-sm font-medium text-slate-400">({services.length})</span>
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => (
              <ServiceCard key={service._id} service={service} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
