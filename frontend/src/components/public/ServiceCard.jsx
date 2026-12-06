import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, HeartPulse, MapPin, UserRound, Wrench } from 'lucide-react';
import Badge from '../ui/Badge';
import { categoryLabel, formatPKR } from '../../lib/constants';

export default function ServiceCard({ service }) {
  const provider = service.provider || {};
  const health = service.category === 'health';
  const CategoryIcon = health ? HeartPulse : Wrench;
  return (
    <article className="card-base group flex h-full flex-col justify-between overflow-hidden p-5 transition-shadow hover:shadow-lg">
      <div>
        <div className={`mb-4 flex h-14 items-center rounded-xl px-4 ${health
          ? 'bg-gradient-to-r from-teal-100 to-emerald-50 text-teal-800'
          : 'bg-gradient-to-r from-amber-100 to-orange-50 text-amber-900'}`}>
          <CategoryIcon aria-hidden="true" className="h-6 w-6" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <Badge tone={service.category}>{categoryLabel(service.category)}</Badge>
          <div className="flex items-center gap-1.5">
            {typeof service.trustScore === 'number' && (
              <Badge tone="active">Trust {service.trustScore}/100</Badge>
            )}
            {service.providerVerified && (
              <Badge tone="verified">
                <BadgeCheck className="h-3.5 w-3.5" />
                Verified
              </Badge>
            )}
          </div>
        </div>

        <h3 className="mt-3 break-words text-lg font-extrabold text-slate-900">{service.name}</h3>

        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
          {provider.name && (
            <span className="inline-flex items-center gap-1">
              <UserRound className="h-3.5 w-3.5 text-slate-400" />
              {provider.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            Doorstep service
          </span>
        </div>

        {service.reasons?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {service.reasons.slice(0, 3).map((reason) => (
              <span
                key={reason}
                className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600"
              >
                {reason}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-600">Starting at</p>
          <p className="text-base font-extrabold text-slate-900">{formatPKR(service.price)}</p>
        </div>
        <Link
          to={`/services/${service._id}`}
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-brand-50 px-3 text-sm font-semibold text-brand-700 hover:bg-brand-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
        >
          Details
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
