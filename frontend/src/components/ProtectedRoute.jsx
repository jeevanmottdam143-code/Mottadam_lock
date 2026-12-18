import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LogoMark } from './Logo.jsx';
import ErrorState from './ErrorState.jsx';

export function Splash() {
  return <div className="min-h-screen grid place-items-center bg-gradient-to-br from-navy to-navy-950"><div className="grid place-items-center gap-4"><LogoMark size={84} className="animate-pulse" /><b className="tracking-[.16em] text-white text-sm">MOTTADAMS LOCK</b></div></div>;
}

export default function ProtectedRoute() {
  const { session, profile, booting, profileError, loadProfile } = useAuth();
  const loc = useLocation();
  if (booting) return <Splash />;
  if (!session) return <Navigate to="/login" state={{ from: loc }} replace />;
  if (!profile) return <div className="min-h-screen grid place-items-center p-6"><div className="max-w-md w-full"><ErrorState message={profileError ? (profileError.response?.data?.error || 'We could not load your account. Check your connection.') : 'Loading your account…'} onRetry={loadProfile} /></div></div>;
  return <Outlet />;
}

export function AdminProtectedRoute() {
  const { session, profile, booting } = useAuth();
  if (booting) return <Splash />;
  if (!session) return <Navigate to="/admin/login" replace />;
  if (!profile) return <Splash />;
  if (profile.role !== 'admin' && profile.role !== 'super_admin') return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
