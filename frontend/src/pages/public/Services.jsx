import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import Pagination from '../../components/ui/Pagination';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import ServiceCard from '../../components/public/ServiceCard';
import { serviceApi } from '../../lib/services';
import { SERVICE_CATEGORIES } from '../../lib/constants';
import useAsyncData from '../../hooks/useAsyncData';

const PAGE_SIZE = 9;

export default function Services() {
  const [params, setParams] = useSearchParams();
  const category = params.get('category') || 'all';
  const query = params.get('q') || '';
  const page = Math.max(1, Number.parseInt(params.get('page'), 10) || 1);

  const [searchInput, setSearchInput] = useState(query);

  useEffect(() => {
    setSearchInput(query);
  }, [query]);

  const { data, loading, error, reload } = useAsyncData(
    () =>
      serviceApi.recommended({
        ...(category !== 'all' && { category }),
        ...(query && { search: query }),
      }),
    [category, query]
  );

  const updateParams = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setParams(next, { replace: true });
  };

  const allServices = data?.items || [];
  const pagination = {
    total: allServices.length,
    page,
    pages: Math.max(1, Math.ceil(allServices.length / PAGE_SIZE)),
  };
  const services = allServices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const activeCategory = SERVICE_CATEGORIES.find((item) => item.value === category);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">Marketplace</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {activeCategory ? activeCategory.label : 'Home & Health Services'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            {activeCategory
              ? activeCategory.description
              : 'Browse services offered by admin-verified providers. Prices are set by the provider and confirmed by the API at booking time.'}
          </p>
        </div>
        {pagination && (
          <p className="text-sm text-slate-500">
            <span className="font-bold text-slate-800">{pagination.total}</span>{' '}
            {pagination.total === 1 ? 'service' : 'services'} available
          </p>
        )}
      </div>

      <div className="card-base mt-6 p-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            updateParams({ q: searchInput.trim(), page: '' });
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search a service, e.g. AC service, home nursing, plumber…"
              className="input-base pl-9"
              aria-label="Search services"
            />
          </div>
          <Button type="submit" variant="secondary">
            <Search className="h-4 w-4" />
            Search
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Category
          </span>
          <button
            type="button"
            onClick={() => updateParams({ category: '', page: '' })}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              category === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          {SERVICE_CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => updateParams({ category: item.value, page: '' })}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                category === item.value
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          {query && (
            <button
              type="button"
              onClick={() => updateParams({ q: '', page: '' })}
              className="ml-auto text-xs font-semibold text-brand-600 hover:underline"
            >
              Clear search “{query}”
            </button>
          )}
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <CardGridSkeleton count={PAGE_SIZE} />
        ) : error ? (
          <ErrorState title="Could not load services" message={error} onRetry={reload} />
        ) : services.length === 0 ? (
          <EmptyState
            title="No services match your filters"
            description="Try another category or search term. Only verified providers are listed here."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ category: '', q: '', page: '' });
                }}
              >
                Clear all filters
              </Button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {services.map((service) => (
                <ServiceCard key={service._id} service={service} />
              ))}
            </div>
            {pagination && pagination.pages > 1 && (
              <div className="card-base mt-6 overflow-hidden">
                <Pagination
                  pagination={pagination}
                  onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
                />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
