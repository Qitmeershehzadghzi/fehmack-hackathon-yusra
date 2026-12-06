import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck } from 'lucide-react';
import Badge from '../../components/ui/Badge';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import { serviceApi } from '../../lib/services';
import { categoryLabel } from '../../lib/constants';
import { initials } from '../../lib/format';
import useAsyncData from '../../hooks/useAsyncData';

/**
 * The API has no public provider directory endpoint. Verified providers are
 * derived from the public service listings, which only include verified providers.
 */
export default function Providers() {
  const { data, loading, error, reload } = useAsyncData(() => serviceApi.list({ limit: 100 }), []);

  const providers = Array.from(
    (data?.items || []).reduce((map, service) => {
      const provider = service.provider;
      if (!provider?._id) return map;
      const entry = map.get(provider._id) || {
        ...provider,
        services: [],
        categories: new Set(),
      };
      entry.services.push(service);
      entry.categories.add(service.category);
      map.set(provider._id, entry);
      return map;
    }, new Map())
      .values()
  ).sort((a, b) => b.services.length - a.services.length);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Directory</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
        Verified providers
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-slate-600">
        Every provider listed here has submitted documents and been verified by a Sahulat admin.
        Open a profile to see the services they offer.
      </p>

      <div className="mt-8">
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <ErrorState title="Could not load providers" message={error} onRetry={reload} />
        ) : providers.length === 0 ? (
          <EmptyState
            title="No verified providers yet"
            description="Providers appear here after an admin verifies their application and they publish a service."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providers.map((provider) => (
              <Link
                key={provider._id}
                to={`/providers/${provider._id}`}
                className="card-base flex h-full flex-col justify-between p-5 transition hover:border-brand-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-brand-600 text-sm font-bold text-white">
                      {initials(provider.name)}
                    </span>
                    <Badge tone="verified">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified
                    </Badge>
                  </div>
                  <h2 className="mt-3 text-base font-bold text-slate-900">{provider.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {provider.services.length} {provider.services.length === 1 ? 'service' : 'services'} listed
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {Array.from(provider.categories).map((category) => (
                      <Badge key={category} tone={category}>
                        {categoryLabel(category)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 border-t border-slate-100 pt-3 text-sm font-semibold text-brand-600">
                  View profile
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
