import type { ReactNode } from 'react';
import { Navigate, Outlet, useSearchParams } from 'react-router-dom';
import { AuthLoading } from '@/components/auth/AuthLoading';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { getSafeRedirectPath } from '@/schemas/auth.schema';

export interface GuestRouteProps {
  children?: ReactNode;
}

/**
 * Guards guest-only pages (`/login`, `/register`, `/forgot-password`).
 * Authenticated customers are redirected to their safe target or `/account`.
 */
export function GuestRoute({ children }: GuestRouteProps) {
  const { user, isLoading } = useAuth();
  const [searchParams] = useSearchParams();

  if (isLoading) {
    return <AuthLoading />;
  }

  if (user) {
    const target = getSafeRedirectPath(searchParams.get('redirect'), ROUTES.account);
    return <Navigate to={target} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
