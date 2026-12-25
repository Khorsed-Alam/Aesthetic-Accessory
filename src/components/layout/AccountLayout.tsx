import type { ReactNode } from 'react';
import { Heart, LayoutDashboard, LogOut, MapPin, Settings, ShoppingBag, User } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

const ACCOUNT_NAV = [
  { label: 'Dashboard', to: ROUTES.account, icon: LayoutDashboard, end: true },
  { label: 'My Profile', to: ROUTES.accountProfile, icon: User, end: false },
  { label: 'My Orders', to: ROUTES.orders, icon: ShoppingBag, end: false },
  { label: 'Saved Addresses', to: ROUTES.accountAddresses, icon: MapPin, end: false },
  { label: 'My Wishlist', to: ROUTES.wishlist, icon: Heart, end: false },
  { label: 'Account Settings', to: ROUTES.accountSettings, icon: Settings, end: false },
];

export interface AccountLayoutProps {
  children?: ReactNode;
}

function getInitials(name?: string | null, email?: string | null): string {
  const source = name?.trim() || email?.trim() || 'AA';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AccountLayout({ children }: AccountLayoutProps) {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Customer';
  const displayEmail = profile?.email || user?.email || '';
  const initials = getInitials(profile?.full_name, user?.email);

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <SectionWrapper surface="default" spacing="sm">
      <Container className="py-gutter-md lg:py-gutter-xl">
        <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
          {/* Desktop Sidebar */}
          <aside className="rounded-xl border border-outline-variant bg-surface-bright p-gutter-lg lg:sticky lg:top-24 lg:col-span-3">
            <div className="mb-gutter-md flex items-center gap-gutter-sm border-b border-outline-variant pb-gutter-md">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-12 w-12 shrink-0 rounded-full border border-outline-variant object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-title-md text-primary"
                >
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate font-title text-title-md text-on-surface">{displayName}</p>
                <p className="truncate font-label text-label-md text-on-surface-variant">
                  {displayEmail}
                </p>
              </div>
            </div>

            <nav aria-label="Account navigation" className="flex flex-wrap gap-1 lg:flex-col">
              {ACCOUNT_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'inline-flex items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change',
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </NavLink>
                );
              })}

              <div className="w-full lg:mt-gutter-sm lg:border-t lg:border-outline-variant lg:pt-gutter-sm">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-full items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface-variant transition-colors hover:bg-error-container hover:text-error cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* Main Account Content */}
          <div className="min-w-0 lg:col-span-9">{children ?? <Outlet />}</div>
        </div>
      </Container>
    </SectionWrapper>
  );
}
