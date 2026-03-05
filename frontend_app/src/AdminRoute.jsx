import { Navigate, useLocation } from 'react-router-dom';
import { getRole, getToken } from './api';

export default function AdminRoute({ children }) {
  const token = getToken();
  const role = getRole();
  const loc = useLocation();

  if (!token) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  if (role !== 'ADMIN') return <Navigate to="/cars" replace />;

  return children;
}
