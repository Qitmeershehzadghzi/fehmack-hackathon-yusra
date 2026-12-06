import { ShieldCheck, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

const HIGHLIGHTS = [
  'Verified home & health professionals at your doorstep',
  'Live booking status with server-generated tracking numbers',
  'Sahulat Wallet with idempotent payments & digital receipts',
];

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="market-hero relative hidden w-1/2 flex-col justify-between overflow-hidden p-12 lg:flex">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-teal-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-brand-600/30 blur-3xl" />

        <div className="relative flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-brand-600 shadow-lg">
              <ShieldCheck className="h-5 w-5 text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">Sahulat</span>
          </Link>
          <Link
            to="/services"
            className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-slate-200 transition hover:bg-white/10"
          >
            Browse services →
          </Link>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
            Trusted Home &amp; Health
            <br />
            <span className="bg-gradient-to-r from-teal-300 to-brand-300 bg-clip-text text-transparent">
              Services on Demand.
            </span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-400">
            Book verified technicians, nurses and home care specialists with live status tracking,
            transparent pricing and instant digital receipts.
          </p>
          <ul className="mt-8 space-y-3">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Sahulat Platform · FEMHACK 2026 · Home &amp; Health Services
        </p>
      </div>

      <div className="flex w-full flex-col justify-center px-5 py-10 sm:px-10 lg:w-1/2 lg:px-16">
        <div className="mx-auto w-full max-w-lg animate-fade-in rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-8">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-brand-600">
                <ShieldCheck className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-slate-900">Sahulat</span>
            </Link>
            <Link to="/services" className="text-xs font-semibold text-brand-600 hover:text-brand-700">
              Browse services
            </Link>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h2>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
          <div className="mt-7">{children}</div>
        </div>
      </div>
    </div>
  );
}
