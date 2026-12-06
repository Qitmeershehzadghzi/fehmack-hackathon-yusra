import { BadgeCheck, CalendarCheck2, ClipboardCheck, CreditCard, FileUp, ListChecks, ShieldCheck, Wrench } from 'lucide-react';

const TRACKS = [
  {
    title: 'For customers',
    description: 'From browsing to a paid receipt in four steps.',
    steps: [
      {
        icon: ListChecks,
        title: 'Browse & compare',
        text: 'Explore home and healthcare services offered by verified providers, with upfront pricing.',
      },
      {
        icon: CalendarCheck2,
        title: 'Book a slot',
        text: 'Pick a date, time slot, service area and full address. The server generates your tracking number.',
      },
      {
        icon: Wrench,
        title: 'Track live',
        text: 'Follow Requested → Accepted → On the way → In Progress → Completed with real-time updates.',
      },
      {
        icon: CreditCard,
        title: 'Pay & keep the receipt',
        text: 'Pay completed bookings from the Sahulat Wallet and download a receipt with a payment reference.',
      },
    ],
  },
  {
    title: 'For providers',
    description: 'Get verified, accept jobs and keep customers informed.',
    steps: [
      {
        icon: FileUp,
        title: 'Apply with documents',
        text: 'Register as a provider and upload a CNIC, licence or certificate (PDF, PNG or JPEG).',
      },
      {
        icon: BadgeCheck,
        title: 'Get verified',
        text: 'An admin reviews your application. Verified providers appear on the public marketplace.',
      },
      {
        icon: ClipboardCheck,
        title: 'Accept job requests',
        text: 'New jobs arrive in your queue in real time. Accept the ones that fit your schedule.',
      },
      {
        icon: ShieldCheck,
        title: 'Update status',
        text: 'Move the booking through On the way, In Progress and Completed so the customer always knows.',
      },
    ],
  },
];

export default function HowItWorksSteps() {
  return (
    <div className="space-y-12">
      {TRACKS.map((track) => (
        <div key={track.title}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-lg font-bold text-slate-900">{track.title}</h3>
            <p className="text-sm text-slate-500">{track.description}</p>
          </div>
          <ol className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {track.steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="card-base relative h-full p-5">
                  <span className="absolute right-4 top-4 text-xs font-bold text-slate-300">
                    0{index + 1}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <h4 className="mt-3 text-sm font-bold text-slate-900">{step.title}</h4>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{step.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
