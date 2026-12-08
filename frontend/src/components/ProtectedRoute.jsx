import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Protects routes against unauthenticated access and restricts role-specific pages.
 * - Unauthenticated users redirect to Login ("/")
 * - Non-authorized users (e.g. non-doctors visiting /doctor) redirect to "/my-appointments"
 */
export default function ProtectedRoute({ children, allowedRoles }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/my-appointments" replace />;
  }

  return children;
}

