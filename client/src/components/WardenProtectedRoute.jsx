
import { Navigate, Outlet } from 'react-router-dom';

export default function WardenProtectedRoute() {
  const storedWarden = sessionStorage.getItem('warden');

  if (!storedWarden) {
    return <Navigate to="/warden/login" replace />;
  }

  try {
    const warden = JSON.parse(storedWarden);

    if (!warden || !warden.username) {
      sessionStorage.removeItem('warden');
      return <Navigate to="/warden/login" replace />;
    }
  } catch (error) {
    sessionStorage.removeItem('warden');
    return <Navigate to="/warden/login" replace />;
  }

  return <Outlet />;
}
