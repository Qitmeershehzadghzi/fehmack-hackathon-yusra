import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck2,
  ClipboardCheck,
  CreditCard,
  HeartPulse,
  Home,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import ServiceCard from '../../components/public/ServiceCard';
import FaqList from '../../components/public/FaqList';
import { serviceApi } from '../../lib/services';
import { SERVICE_CATEGORIES, statusLabel } from '../../lib/constants';
import useAsyncData from '../../hooks/useAsyncData';
import { useAuth } from '../../context/AuthContext';
import { initials } from '../../lib/format';

const LIFECYCLE = ['requested', 'accepted', 'on_the_way', 'in_progress', 'completed'];

const CATEGORY_ICONS = { home: Home, health: HeartPulse };

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">{eyebrow}</p>
        )}
        <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h2>
        {description && <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { data, loading, error, reload } = useAsyncData(() => serviceApi.list({ limit: 6 }), []);

  const services = data?.items || [];
  const providers = Array.from(
    services
      .reduce((map, service) => {
        const provider = service.provider;
        if (provider?._id && !map.has(provider._id)) map.set(provider._id, provider);
        return map;
      }, new Map())
      .values()
  ).slice(0, 4);

  return (
    <div>
      {/* Hero */}
      <section className="market-hero relative overflow-hidden">
        <div className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-teal-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-brand-600/25 blur-3xl" />

        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              Home &amp; healthcare services across Karachi
            </span>

            <h1 className="mt-5 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl xl:text-6xl">
              Trusted home &amp; health services,
              <span className="bg-gradient-to-r from-teal-300 to-brand-300 bg-clip-text text-transparent">
                {' '}
                booked in minutes.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
              Sahulat connects you with verified electricians, plumbers, nurses and therapists.
              Book a slot, follow the job status live, and pay from your Sahulat Wallet with a
              receipt you can keep.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/services">
                <Button size="lg">
                  Browse services
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to={isAuthenticated ? '/dashboard' : '/register'}>
                <span className="inline-flex h-11 items-center rounded-xl border border-white/25 bg-white/5 px-5 text-sm font-semibold text-white transition hover:bg-white/15">
                  {isAuthenticated ? 'Go to dashboard' : 'Become a provider'}
                </span>
              </Link>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-300">
              <li className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-teal-400" />
                Admin-verified providers
              </li>
              <li className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                Server-generated tracking numbers
              </li>
              <li className="inline-flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-teal-400" />
                Idempotent wallet payments
              </li>
            </ul>
          </div>

          {/* Lifecycle preview */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-3xl border border-white/20 bg-slate-950/35 p-5 shadow-2xl backdrop-blur sm:p-7">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Booking lifecycle
                  </p>
                  <p className="mt-1 font-mono text-sm font-bold text-white">SH-2026-####</p>
                </div>
                <Badge tone="neutral">Preview</Badge>
              </div>

              <ol className="mt-4 space-y-3">
                {LIFECYCLE.map((status, index) => (
                  <li key={status} className="flex items-center gap-3">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                        index < 3
                          ? 'bg-teal-400 text-slate-900'
                          : index === 3
                          ? 'bg-white text-slate-900'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p
                        className={`text-sm font-semibold ${
                          index <= 3 ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {statusLabel(status)}
                      </p>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
                        <div
                          className={`h-full rounded-full ${
                            index <= 3 ? 'bg-teal-400' : 'bg-transparent'
                          }`}
                          style={{ width: index < 3 ? '100%' : index === 3 ? '55%' : '0%' }}
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ol>

              <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-slate-400">
                Illustrative status flow — every real booking is tracked by the API with a read-only
                history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          eyebrow="Service categories"
          title="Two marketplaces, one trusted platform"
          description="Sahulat covers the jobs you need at home and the care your family needs."
        />

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {SERVICE_CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category.value] || Wrench;
            return (
              <Link
                key={category.value}
                to={`/services?category=${category.value}`}
                className="group card-base flex flex-col justify-between p-6 transition hover:border-brand-200 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="h-5 w-5" />
                    </span>
                    <Badge tone={category.value}>{category.label}</Badge>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-slate-900">{category.label}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{category.description}</p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {category.examples.map((example) => (
                      <span
                        key={example}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                      >
                        {example}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-600">
                  Explore {category.label.toLowerCase()}
                  <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured services from the API */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
          <SectionHeading
            eyebrow="Marketplace"
            title="Recently added services"
            description="Every listing below comes from verified providers in the live API."
            action={
              <Link to="/services" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                View all services →
              </Link>
            }
          />

          <div className="mt-8">
            {loading ? (
              <CardGridSkeleton count={6} />
            ) : error ? (
              <ErrorState title="Could not load services" message={error} onRetry={reload} />
            ) : services.length === 0 ? (
              <div className="card-base px-6 py-12 text-center">
                <h3 className="text-sm font-semibold text-slate-800">No services published yet</h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                  Verified providers publish their services here. Once an admin verifies a provider
                  application, their listings appear in this section.
                </p>
                <Link to="/register" className="mt-4 inline-block">
                  <Button size="sm" variant="outline">
                    Apply as a provider
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {services.map((service) => (
                  <ServiceCard key={service._id} service={service} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* How it works (condensed) */}
      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="A clear path from request to receipt"
          action={
            <Link to="/how-it-works" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Full walkthrough →
            </Link>
          }
        />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ClipboardCheck, title: 'Choose a service', text: 'Filter home or health services and compare upfront prices.' },
            { icon: CalendarCheck2, title: 'Book your slot', text: 'Add your area, address and appointment time. Get a tracking number.' },
            { icon: ShieldCheck, title: 'Track the job', text: 'Live status updates arrive through an authenticated socket connection.' },
            { icon: CreditCard, title: 'Pay and review', text: 'Settle completed bookings from the wallet; download the receipt.' },
          ].map((step, index) => {
            const StepIcon = step.icon;
            return (
              <div key={step.title} className="card-base relative p-5">
                <span className="absolute right-4 top-4 text-xs font-bold text-slate-300">
                  0{index + 1}
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                  <StepIcon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-500">{step.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Verified providers */}
      {!loading && !error && providers.length > 0 && (
        <section className="border-y border-slate-200 bg-slate-50">
          <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6">
            <SectionHeading
              eyebrow="Verified professionals"
              title="Meet providers on the platform"
              description="Each provider below has passed document review by an admin."
              action={
                <Link to="/providers" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                  All providers →
                </Link>
              }
            />
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {providers.map((provider) => (
                <Link
                  key={provider._id}
                  to={`/providers/${provider._id}`}
                  className="card-base flex items-center gap-3 p-4 transition hover:border-brand-200 hover:shadow-md"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-brand-600 text-sm font-bold text-white">
                    {initials(provider.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{provider.name}</p>
                    <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified provider
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      <section className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
        <SectionHeading eyebrow="FAQ" title="Questions customers ask" />
        <div className="mt-8">
          <FaqList limit={5} />
        </div>
        <div className="mt-6 text-center">
          <Link to="/faq" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Read all questions →
          </Link>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6">
        <div className="relative overflow-hidden rounded-2xl bg-slate-900 px-6 py-12 sm:px-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-500/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                Ready to book your first service?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Create a free customer account, choose a verified provider and track the job from
                request to receipt.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={isAuthenticated ? '/services' : '/register'}>
                <Button size="lg">
                  {isAuthenticated ? 'Browse services' : 'Create account'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white/20 bg-white/5 text-white hover:bg-white/10"
                >
                  Sign in
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
