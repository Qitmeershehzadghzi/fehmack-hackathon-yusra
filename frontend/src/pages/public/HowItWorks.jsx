import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardCheck, FileCheck2, ShieldCheck } from 'lucide-react';
import Button from '../../components/ui/Button';
import HowItWorksSteps from '../../components/public/HowItWorksSteps';

const RULES = [
  {
    icon: ClipboardCheck,
    title: 'Every status is server-validated',
    text: 'Requested → Accepted → On the way → In Progress → Completed. The backend rejects jumps, and customers can only cancel before the provider is on the way.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified providers only',
    text: 'A provider must be verified by an admin and publish a service before customers can book them.',
  },
  {
    icon: FileCheck2,
    title: 'Documents stay private',
    text: 'Verification documents are uploaded over multipart/form-data and served only to the owning provider or an admin.',
  },
];

export default function HowItWorks() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">How Sahulat works</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900">
        Book a verified professional, follow every step, and keep the receipt
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
        Sahulat is built around a booking lifecycle that the API owns. The interface only shows
        actions the backend permits, so what you see always matches what the server will accept.
      </p>

      <div className="mt-10">
        <HowItWorksSteps />
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
        {RULES.map((rule) => {
          const RuleIcon = rule.icon;
          return (
            <div key={rule.title} className="card-base p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
                <RuleIcon className="h-[18px] w-[18px]" />
              </span>
              <h3 className="mt-3 text-sm font-bold text-slate-900">{rule.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{rule.text}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 px-6 py-8">
        <div>
          <h2 className="text-xl font-extrabold text-white">Start with a service you need</h2>
          <p className="mt-1 text-sm text-slate-300">
            Browse live listings or create an account to book your first slot.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/services">
            <Button>
              Browse services
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/register">
            <Button variant="outline" className="border-white/20 bg-white/5 text-white hover:bg-white/10">
              Create account
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
