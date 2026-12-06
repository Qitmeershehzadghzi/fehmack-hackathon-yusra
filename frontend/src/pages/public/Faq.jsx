import { Link } from 'react-router-dom';
import FaqList from '../../components/public/FaqList';

export default function Faq() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-600">FAQ</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
        Frequently asked questions
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        How bookings, payments, verification and live tracking work on Sahulat.
      </p>

      <div className="mt-8">
        <FaqList />
      </div>

      <div className="card-base mt-8 flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Still have a question?</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Create an account and raise it with the provider after your booking is accepted.
          </p>
        </div>
        <Link to="/register" className="text-sm font-semibold text-brand-600 hover:underline">
          Create an account →
        </Link>
      </div>
    </div>
  );
}
