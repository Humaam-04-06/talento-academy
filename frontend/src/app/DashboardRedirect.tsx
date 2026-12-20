import { Navigate } from 'react-router-dom';
import { useAuth } from '@/features/authentication/AuthProvider';
import { dashboardPathForRole } from '@/types/auth';

export function DashboardRedirect() {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={dashboardPathForRole(user.role)} replace />;
}
