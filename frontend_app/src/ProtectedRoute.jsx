import { Navigate, useLocation } from 'react-router-dom';
import { getToken } from './api';

export default function ProtectedRoute({ children }) {
  const token = getToken();
  const loc = useLocation();

  if (!token) {
    return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname)}`} replace />;
  }
  return children;
}
