import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';
import { ProtectedRoute, GuestRoute } from './components/layout/ProtectedRoute';

import Landing from './pages/public/Landing';
import PublicServices from './pages/public/Services';
import ServiceDetail from './pages/public/ServiceDetail';
import Providers from './pages/public/Providers';
import ProviderProfile from './pages/public/ProviderProfile';
import HowItWorks from './pages/public/HowItWorks';
import Track from './pages/public/Track';
import Faq from './pages/public/Faq';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

import Dashboard from './pages/Dashboard';
import CustomerBookings from './pages/customer/Bookings';
import BookingDetails from './pages/customer/BookingDetails';
import Wallet from './pages/customer/Wallet';
import Receipt from './pages/customer/Receipt';
import ProviderJobs from './pages/provider/Jobs';
import ProviderOnboarding from './pages/provider/Onboarding';
import ProviderAvailability from './pages/provider/Availability';
import AdminBookings from './pages/admin/Bookings';
import AdminProviders from './pages/admin/Providers';
import AdminUsers from './pages/admin/Users';
import Notifications from './pages/Notifications';
import Assistant from './pages/Assistant';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="/services" element={<PublicServices />} />
        <Route path="/services/:id" element={<ServiceDetail />} />
        <Route path="/providers" element={<Providers />} />
        <Route path="/providers/:id" element={<ProviderProfile />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/track" element={<Track />} />
      </Route>

      <Route element={<GuestRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Authenticated workspaces */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/bookings/:id" element={<BookingDetails />} />
          <Route path="/bookings/:id/receipt" element={<Receipt />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/profile" element={<Profile />} />

          <Route element={<ProtectedRoute roles={['customer']} />}>
            <Route path="/bookings" element={<CustomerBookings />} />
            <Route path="/wallet" element={<Wallet />} />
          </Route>

          <Route element={<ProtectedRoute roles={['provider']} />}>
            <Route path="/provider/jobs" element={<ProviderJobs />} />
            <Route path="/provider/onboarding" element={<ProviderOnboarding />} />
            <Route path="/provider/availability" element={<ProviderAvailability />} />
          </Route>

          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin/bookings" element={<AdminBookings />} />
            <Route path="/admin/providers" element={<AdminProviders />} />
            <Route path="/users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>

      <Route path="/404" element={<NotFound />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
