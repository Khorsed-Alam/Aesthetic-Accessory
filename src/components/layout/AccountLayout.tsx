import type { ReactNode } from 'react';
import {
  Bell,
  Globe,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Moon,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { SectionWrapper } from '@/components/layout/SectionWrapper';
import { IconButton } from '@/components/ui/icon-button';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { getDashboardCopy } from '@/lib/dashboard-i18n';
import { cn } from '@/lib/utils';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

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
  const location = useLocation();

  const theme = useDashboardPrefs((s) => s.theme);
  const locale = useDashboardPrefs((s) => s.locale);
  const toggleTheme = useDashboardPrefs((s) => s.toggleTheme);
  const toggleLocale = useDashboardPrefs((s) => s.toggleLocale);
  const copy = getDashboardCopy(locale);

  const accountNav = [
    { label: copy.dashboard, to: ROUTES.account, icon: LayoutDashboard, end: true },
    { label: copy.myProfile, to: ROUTES.accountProfile, icon: User, end: false },
    { label: copy.myOrders, to: ROUTES.orders, icon: ShoppingBag, end: false },
    { label: copy.savedAddresses, to: ROUTES.accountAddresses, icon: MapPin, end: false },
    { label: copy.myWishlist, to: ROUTES.wishlist, icon: Heart, end: false },
    { label: 'Security', to: ROUTES.accountSecurity, icon: ShieldCheck, end: false },
    { label: 'Notifications', to: ROUTES.accountNotifications, icon: Bell, end: false },
    { label: copy.accountSettings, to: ROUTES.accountSettings, icon: Settings, end: false },
  ];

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
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Responsive Account Sidebar */}
          <aside className="rounded-2xl border border-outline-variant bg-surface-bright p-5 shadow-[var(--shadow-ambient)] lg:sticky lg:top-24 lg:col-span-3">
            <div className="mb-4 flex items-center justify-between gap-2 border-b border-outline-variant pb-4">
              <div className="flex min-w-0 items-center gap-3">
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={displayName}
                    className="h-11 w-11 shrink-0 rounded-full border border-outline-variant object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-container font-headline text-title-md text-primary"
                  >
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-title text-title-md text-on-surface">{displayName}</p>
                  <p className="truncate font-label text-label-sm text-on-surface-variant">
                    {displayEmail}
                  </p>
                </div>
              </div>
            </div>

            {/* Compact Theme & Language Controls */}
            <div className="mb-3 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={copy.switchLanguage}
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3 font-label text-label-sm font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
              >
                <Globe className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{locale === 'en' ? 'বাংলা' : 'English'}</span>
              </button>
              <IconButton
                aria-label={theme === 'dark' ? copy.lightMode : copy.darkMode}
                size="sm"
                onClick={toggleTheme}
                className="border border-outline-variant bg-surface hover:border-primary hover:text-primary"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.75} />
                )}
              </IconButton>
            </div>

            <nav
              aria-label="Account navigation"
              className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:flex-col lg:overflow-visible lg:pb-0"
            >
              {accountNav.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cn(
                        'group relative inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 font-label text-label-md transition-all duration-200 lg:w-full lg:text-label-lg',
                        isActive
                          ? 'bg-primary-container text-on-primary-container'
                          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="hidden lg:block lg:absolute lg:left-0 lg:top-1/2 lg:h-5 lg:w-1 lg:-translate-y-1/2 lg:rounded-r-full lg:bg-primary"
                          />
                        )}
                        <Icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110',
                            isActive && 'text-primary'
                          )}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap">{item.label}</span>
                      </>
                    )}
                  </NavLink>
                );
              })}

              <div className="shrink-0 lg:mt-2 lg:w-full lg:border-t lg:border-outline-variant lg:pt-2">
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-label text-label-md text-error transition-colors hover:bg-error/10 lg:w-full lg:text-label-lg"
                >
                  <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                  <span className="whitespace-nowrap">{copy.logout}</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* Animated Account Content */}
          <div key={location.pathname} className="aa-dash-page min-w-0 lg:col-span-9">
            {children ?? <Outlet />}
          </div>
        </div>
      </Container>
    </SectionWrapper>
  );
}
