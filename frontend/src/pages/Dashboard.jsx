import { useAuth } from '../context/AuthContext';
import CustomerDashboard from './customer/Dashboard';
import ProviderDashboard from './provider/Dashboard';
import AdminDashboard from './admin/Dashboard';

/** Renders the dashboard that belongs to the signed-in role. */
export default function Dashboard() {
  const { isAdmin, isProvider } = useAuth();

  if (isAdmin) return <AdminDashboard />;
  if (isProvider) return <ProviderDashboard />;
  return <CustomerDashboard />;
}
