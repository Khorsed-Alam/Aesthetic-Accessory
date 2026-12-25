import { useState, type ReactNode } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Gem,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  ShoppingBag,
  Store,
  Sun,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { BRAND, ROUTES } from '@/lib/constants';
import { getDashboardCopy } from '@/lib/dashboard-i18n';
import { cn } from '@/lib/utils';
import { useDashboardPrefs } from '@/stores/dashboard-prefs.store';

export interface AdminLayoutProps {
  title?: string;
  children?: ReactNode;
}

/**
 * Premium responsive Admin Portal layout with collapsible sidebar, mobile drawer,
 * light/dark theme toggle, EN/BN language toggle, and smooth page transitions.
 * Displays strictly real existing admin routes only.
 */
export function AdminLayout({ title, children }: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const theme = useDashboardPrefs((s) => s.theme);
  const locale = useDashboardPrefs((s) => s.locale);
  const collapsed = useDashboardPrefs((s) => s.sidebarCollapsed);
  const toggleTheme = useDashboardPrefs((s) => s.toggleTheme);
  const toggleLocale = useDashboardPrefs((s) => s.toggleLocale);
  const toggleCollapsed = useDashboardPrefs((s) => s.toggleSidebarCollapsed);

  const copy = getDashboardCopy(locale);
  const resolvedTitle = title ?? copy.dashboardOverview;

  const navItems = [
    { label: copy.dashboard, to: ROUTES.admin, icon: LayoutDashboard, end: true },
    { label: copy.products, to: ROUTES.adminProducts, icon: Package, end: false },
    { label: copy.addProduct, to: ROUTES.adminProductNew, icon: Plus, end: true },
    { label: copy.orders, to: ROUTES.adminOrders, icon: ShoppingBag, end: false },
    { label: copy.payments, to: ROUTES.adminPayments, icon: CreditCard, end: false },
  ];

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  const renderNavContent = (inDrawer: boolean) => {
    const showCompact = !inDrawer && collapsed;
    return (
      <nav
        aria-label="Admin navigation"
        className="flex flex-1 flex-col gap-1.5 overflow-y-auto p-3"
      >
        {navItems.map(({ label, to, icon: Icon, end }) => {
          const linkEl = (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 font-label text-label-lg transition-all duration-200',
                  showCompact && 'justify-center px-0',
                  isActive
                    ? 'bg-primary-container text-on-primary-container shadow-xs'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary transition-all duration-200"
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
                  {!showCompact && <span className="truncate">{label}</span>}
                </>
              )}
            </NavLink>
          );

          if (inDrawer) {
            return (
              <DrawerClose key={to} asChild>
                {linkEl}
              </DrawerClose>
            );
          }

          if (showCompact) {
            return (
              <Tooltip key={to}>
                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            );
          }

          return linkEl;
        })}
      </nav>
    );
  };

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'hidden border-r border-outline-variant bg-surface-bright transition-[width] duration-300 ease-out lg:sticky lg:top-0 lg:flex lg:h-screen lg:shrink-0 lg:flex-col',
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        )}
      >
        <div
          className={cn(
            'flex items-center border-b border-outline-variant py-4',
            collapsed ? 'justify-center px-2' : 'justify-between gap-2 px-5'
          )}
        >
          <Link to={ROUTES.admin} className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
              <Gem className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
            </span>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block truncate font-headline text-title-md text-on-surface">
                  {BRAND.name}
                </span>
                <span className="block font-label text-[11px] text-on-surface-variant">
                  {copy.adminPortal}
                </span>
              </div>
            )}
          </Link>
        </div>

        {renderNavContent(false)}

        <div className="flex flex-col gap-1 border-t border-outline-variant p-3">
          <Link
            to={ROUTES.home}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2 font-label text-label-lg text-on-surface-variant transition-colors hover:bg-surface-container-low hover:text-primary',
              collapsed && 'justify-center px-0'
            )}
            title={collapsed ? copy.viewStorefront : undefined}
          >
            <Store className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
            {!collapsed && <span>{copy.viewStorefront}</span>}
          </Link>
          {user && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              title={collapsed ? copy.logout : undefined}
              className={cn(
                'flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left font-label text-label-lg text-error transition-colors hover:bg-error/10',
                collapsed && 'justify-center px-0'
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
              {!collapsed && <span>{copy.logout}</span>}
            </button>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? copy.expandSidebar : copy.collapseSidebar}
            className={cn(
              'mt-1 flex w-full cursor-pointer items-center gap-3 rounded-xl border border-outline-variant/70 px-3 py-2 font-label text-label-sm text-on-surface-variant transition-colors hover:border-primary/40 hover:text-primary',
              collapsed && 'justify-center px-0'
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{copy.collapseSidebar}</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-bright/95 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
                <DrawerTrigger asChild>
                  <IconButton aria-label={copy.openMenu} className="lg:hidden">
                    <Menu className="h-5 w-5" strokeWidth={1.6} />
                  </IconButton>
                </DrawerTrigger>
                <DrawerContent side="left">
                  <DrawerHeader>
                    <DrawerTitle>{BRAND.name}</DrawerTitle>
                    <DrawerDescription>{copy.adminPortal}</DrawerDescription>
                  </DrawerHeader>
                  {renderNavContent(true)}
                  <div className="flex flex-col gap-1 border-t border-outline-variant p-3">
                    <DrawerClose asChild>
                      <Link
                        to={ROUTES.home}
                        className="flex items-center gap-3 rounded-xl px-3 py-2 font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low"
                      >
                        <Store className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        <span>{copy.viewStorefront}</span>
                      </Link>
                    </DrawerClose>
                    {user && (
                      <button
                        type="button"
                        onClick={() => void handleLogout()}
                        className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left font-label text-label-lg text-error hover:bg-error/10"
                      >
                        <LogOut className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
                        <span>{copy.logout}</span>
                      </button>
                    )}
                  </div>
                </DrawerContent>
              </Drawer>
              <h1 className="truncate font-headline text-title-lg text-on-surface sm:text-headline-sm">
                {resolvedTitle}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={toggleLocale}
                aria-label={copy.switchLanguage}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3 font-label text-label-sm font-medium text-on-surface transition-colors hover:border-primary hover:text-primary"
              >
                <Globe className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{locale === 'en' ? 'বাং' : 'EN'}</span>
              </button>

              <IconButton
                aria-label={theme === 'dark' ? copy.lightMode : copy.darkMode}
                onClick={toggleTheme}
                className="border border-outline-variant bg-surface hover:border-primary hover:text-primary"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.75} />
                )}
              </IconButton>

              {user?.email && (
                <span className="hidden max-w-[200px] truncate rounded-full bg-surface-container-low px-3 py-1 font-label text-label-sm text-on-surface-variant md:inline-flex">
                  {user.email}
                </span>
              )}
            </div>
          </div>
        </header>

        <main key={location.pathname} className="aa-dash-page flex-1 p-4 sm:p-6 lg:p-8">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
}
