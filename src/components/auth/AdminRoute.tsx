import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { AuthLoading } from '@/components/auth/AuthLoading';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useIsStaff } from '@/hooks/useCatalog';
import { ROUTES } from '@/lib/constants';

export interface AdminRouteProps {
  children?: ReactNode;
}

/**
 * Guards `/admin/*` pages using PostgreSQL `public.is_admin_or_staff()` RPC.
 * IMPORTANT: Frontend route guards are UX only — all catalog writes, inventory updates,
 * and Storage mutations remain strictly enforced by PostgreSQL Row Level Security.
 */
export function AdminRoute({ children }: AdminRouteProps) {
  const { user, isLoading: authLoading } = useAuth();
  const { data: isStaff, isLoading: roleLoading } = useIsStaff();
  const location = useLocation();

  if (authLoading || (user && roleLoading)) {
    return <AuthLoading label="Verifying staff access…" />;
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}`;
    return <Navigate to={`${ROUTES.login}?redirect=${encodeURIComponent(returnTo)}`} replace />;
  }

  if (!user.email_confirmed_at) {
    const query = user.email ? `?email=${encodeURIComponent(user.email)}` : '';
    return <Navigate to={`${ROUTES.verifyEmail}${query}`} replace />;
  }

  if (!isStaff) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface p-gutter-lg">
        <div className="w-full max-w-md rounded-xl border border-outline-variant bg-surface-bright p-gutter-xl">
          <EmptyState
            icon={
              <ShieldAlert className="h-7 w-7 text-error" strokeWidth={1.5} aria-hidden="true" />
            }
            title="Access Restricted"
            description="This admin area is restricted to authorized Aesthetic Accessory staff and administrators."
            action={
              <div className="flex flex-wrap justify-center gap-gutter-sm">
                <Button asChild>
                  <Link to={ROUTES.home}>Return to Storefront</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to={ROUTES.account}>My Account</Link>
                </Button>
              </div>
            }
          />
        </div>
      </div>
    );
  }

  return children ? <>{children}</> : <Outlet />;
}
