import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  BriefcaseMedical,
  ClipboardList,
  Wallet,
  Bell,
  FileCheck2,
  Users,
  UserCircle,
  LogOut,
  Menu,
  X,
  Wifi,
  WifiOff,
  ExternalLink,
  HardHat,
  CalendarClock,
  Bot,
  Languages,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLanguage } from '../../context/LanguageContext';
import Badge from '../ui/Badge';
import { initials } from '../../lib/format';

const NAV_BY_ROLE = {
  customer: [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/services', label: 'Browse Services', icon: BriefcaseMedical },
    { to: '/bookings', label: 'My Bookings', icon: ClipboardList },
    { to: '/wallet', label: 'Sahulat Wallet', icon: Wallet },
    { to: '/assistant', label: 'AI Assistant', icon: Bot },
    { to: '/notifications', label: 'Notifications', icon: Bell, showUnread: true },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
  provider: [
    { to: '/dashboard', label: 'Provider Hub', icon: LayoutDashboard, end: true },
    { to: '/provider/jobs', label: 'Job Queue', icon: ClipboardList },
    { to: '/provider/onboarding', label: 'Verification', icon: FileCheck2 },
    { to: '/provider/availability', label: 'Availability', icon: CalendarClock },
    { to: '/notifications', label: 'Notifications', icon: Bell, showUnread: true },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
  admin: [
    { to: '/dashboard', label: 'Admin Analytics', icon: LayoutDashboard, end: true },
    { to: '/admin/bookings', label: 'All Bookings', icon: ClipboardList },
    { to: '/admin/providers', label: 'Provider Approvals', icon: FileCheck2 },
    { to: '/users', label: 'Users', icon: Users },
    { to: '/notifications', label: 'Notifications', icon: Bell, showUnread: true },
    { to: '/profile', label: 'Profile', icon: UserCircle },
  ],
};

export const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/services': 'Home & Health Services',
  '/bookings': 'My Bookings',
  '/wallet': 'Sahulat Wallet & Payments',
  '/notifications': 'Notifications',
  '/provider/jobs': 'Job Queue',
  '/provider/onboarding': 'Provider Verification',
  '/provider/availability': 'Weekly Availability',
  '/admin/providers': 'Provider Verification Queue',
  '/admin/bookings': 'All Bookings',
  '/users': 'User Management',
  '/profile': 'My Profile',
};

export default function DashboardLayout() {
  const { user, role, logout } = useAuth();
  const { unreadCount, socketConnected } = useNotifications();
  const { lang, isRtl, toggleLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [browserOnline, setBrowserOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const sync = () => setBrowserOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  const live = browserOnline && socketConnected;
  const connectionLabel = live ? 'Live' : browserOnline ? 'Online' : 'Offline';

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const navItems = NAV_BY_ROLE[role] || NAV_BY_ROLE.customer;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const pageTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.includes('/receipt')
      ? 'Payment Receipt'
      : location.pathname.match(/^\/bookings\/[^/]+$/)
      ? 'Booking Details'
      : 'Sahulat');

  return (
    <div className="workspace-surface min-h-screen" data-role={role}>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`workspace-rail fixed inset-y-0 start-0 z-40 flex w-64 max-w-[88vw] flex-col bg-slate-900 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : isRtl ? 'translate-x-full' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <NavLink to="/dashboard" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-400 to-brand-500">
              <ShieldCheck className="h-[18px] w-[18px] text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">{t('Sahulat')}</span>
          </NavLink>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label={t('Close menu')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="workspace-nav flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label={t('Main navigation')}>
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {t(role)} {t('workspace')}
          </p>
          {navItems.map(({ to, label, icon: Icon, end, showUnread }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-white shadow-inner'
                    : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="h-[18px] w-[18px]" />
                {t(label)}
              </span>
              {showUnread && unreadCount > 0 && (
                <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-3 py-3">
          <Link
            to="/"
            className="mb-2 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-slate-100"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            View public website
          </Link>
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-brand-600 text-xs font-bold text-white">
              {initials(user?.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
              <p className="truncate text-xs capitalize text-slate-400">{t(role)}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
              title={t('Log out')}
              aria-label={t('Log out')}
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:ps-64">
        <header className="workspace-toolbar sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
              aria-label={t('Open menu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="workspace-heading min-w-0">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {t(pageTitle)}
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">{t('Signed in as')} <bdi>{user?.email}</bdi></p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              title={t('Switch English / Urdu')}
            >
              <Languages className="h-3.5 w-3.5 text-brand-600" />
              {lang === 'en' ? 'اردو' : 'EN'}
            </button>
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset sm:inline-flex ${
                socketConnected
                  ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                  : 'bg-slate-100 text-slate-600 ring-slate-500/20'
              }`}
              title={t(live ? 'Real-time updates connected' : browserOnline ? 'Online · real-time connection unavailable' : 'Browser is offline')}
            >
              {browserOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {t(connectionLabel)}
            </span>

            <Link
              to="/notifications"
              className="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label={`${t('Notifications')} (${unreadCount} ${t('unread')})`}
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            {role === 'provider' && (
              <Badge tone="provider" className="hidden sm:inline-flex">
                <HardHat className="h-3.5 w-3.5" />
                Provider
              </Badge>
            )}
            {role === 'admin' && (
              <Badge tone="admin" className="hidden sm:inline-flex">
                Admin
              </Badge>
            )}
            {role === 'customer' && (
              <Badge tone="customer" className="hidden sm:inline-flex">
                Customer
              </Badge>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-7 lg:py-9">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
