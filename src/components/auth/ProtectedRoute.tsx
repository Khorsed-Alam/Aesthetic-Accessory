import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoading } from '@/components/auth/AuthLoading';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';

export interface ProtectedRouteProps {
  children?: ReactNode;
}

/**
 * Guards customer-only pages (`/account/*`). Unauthenticated visitors redirect to
 * `/login?redirect=<encodedPath>`, and unconfirmed users redirect to `/verify-email`
 * so they cannot access protected customer pages before verifying their email.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <AuthLoading />;
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`${ROUTES.login}?redirect=${encodeURIComponent(returnTo)}`} replace />;
  }

  if (!user.email_confirmed_at) {
    const query = user.email ? `?email=${encodeURIComponent(user.email)}` : '';
    return <Navigate to={`${ROUTES.verifyEmail}${query}`} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
