import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  ArrowRight,
  LayoutDashboard,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/services', label: 'Services' },
  { to: '/providers', label: 'Verified Providers' },
  { to: '/how-it-works', label: 'How it works' },
  { to: '/assistant', label: 'AI Assistant' },
  { to: '/faq', label: 'FAQ' },
];

const FOOTER_LINKS = {
  Services: [
    { to: '/services?category=home', label: 'Home services' },
    { to: '/services?category=health', label: 'Health services' },
    { to: '/providers', label: 'Verified providers' },
  ],
  Platform: [
    { to: '/how-it-works', label: 'How it works' },
    { to: '/track', label: 'Track a booking' },
    { to: '/faq', label: 'FAQ' },
    { to: '/register', label: 'Become a provider' },
  ],
  Account: [
    { to: '/login', label: 'Sign in' },
    { to: '/register', label: 'Create account' },
    { to: '/dashboard', label: 'Dashboard' },
  ],
};

function BrandMark({ compact = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-brand-600 shadow-sm">
        <ShieldCheck className="h-5 w-5 text-white" />
      </span>
      {!compact && <span className="text-lg font-extrabold tracking-tight text-slate-900">Sahulat</span>}
    </Link>
  );
}

export default function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandMark />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Public navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">
                  <LayoutDashboard className="h-4 w-4" />
                  {user?.name?.split(' ')[0] ? `${user.name.split(' ')[0]}'s dashboard` : 'Dashboard'}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 pb-4 pt-2 lg:hidden">
            <nav className="flex flex-col" aria-label="Mobile navigation">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
                    }`
                  }
                >
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
              {isAuthenticated ? (
                <Link to="/dashboard">
                  <Button className="w-full">Go to dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login">
                    <Button variant="outline" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button className="w-full">Create an account</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-brand-600">
                <ShieldCheck className="h-5 w-5 text-white" />
              </span>
              <span className="text-lg font-extrabold tracking-tight text-white">Sahulat</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-400">
              A Pakistani home &amp; healthcare service booking marketplace. Book verified
              professionals, follow every job from Requested to Completed, and pay with the
              Sahulat Wallet.
            </p>
            <ul className="mt-5 space-y-2 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-400" />
                Karachi, Pakistan
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal-400" />
                support@sahulat.pk
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-teal-400" />
                021-111-724-852
              </li>
            </ul>
          </div>

          {Object.entries(FOOTER_LINKS).map(([heading, links]) => (
            <div key={heading}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">{heading}</h3>
              <ul className="mt-3 space-y-2 text-sm">
                {links.map((link) => (
                  <li key={`${heading}-${link.label}`}>
                    <Link to={link.to} className="text-slate-400 transition hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
            <p>© {new Date().getFullYear()} Sahulat. Built for FEMHACK 2026.</p>
            <p>Home &amp; Health services · Demo environment with simulated wallet payments.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
