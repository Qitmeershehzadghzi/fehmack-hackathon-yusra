import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../ui/Spinner';

/**
 * Frontend route guards are a UX convenience only — the backend still
 * authorizes every request (JWT + role middleware).
 */
export function ProtectedRoute({ roles = null }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Checking your session..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  const role = user.role === 'user' ? 'customer' : user.role;
  if (Array.isArray(roles) && !roles.includes(role)) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}

export function GuestRoute() {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader label="Loading..." />;
  if (user) return <Navigate to="/dashboard" replace />;

  return <Outlet />;
}
