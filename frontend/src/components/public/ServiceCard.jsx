import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, MapPin, UserRound } from 'lucide-react';
import Badge from '../ui/Badge';
import { categoryLabel, formatPKR } from '../../lib/constants';

export default function ServiceCard({ service }) {
  const provider = service.provider || {};
  return (
    <article className="card-base flex h-full flex-col justify-between p-5 transition hover:border-brand-200 hover:shadow-md">
      <div>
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

        <h3 className="mt-3 text-base font-bold text-slate-900">{service.name}</h3>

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
          <p className="text-[11px] uppercase tracking-wide text-slate-400">Starting at</p>
          <p className="text-base font-extrabold text-slate-900">{formatPKR(service.price)}</p>
        </div>
        <Link
          to={`/services/${service._id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Details
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
