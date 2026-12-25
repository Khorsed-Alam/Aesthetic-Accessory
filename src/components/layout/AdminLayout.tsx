import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  CreditCard,
  Gem,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Ticket,
  Users,
  Warehouse,
} from 'lucide-react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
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
import { useAuth } from '@/hooks/useAuth';
import { BRAND, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

const activeAdminNav = [
  { label: 'Dashboard', to: ROUTES.admin, icon: LayoutDashboard, end: true },
  { label: 'Products', to: ROUTES.adminProducts, icon: Package, end: false },
  { label: 'Add Product', to: ROUTES.adminProductNew, icon: Plus, end: true },
  { label: 'Orders', to: ROUTES.adminOrders, icon: ShoppingBag, end: false },
  { label: 'Payments', to: ROUTES.adminPayments, icon: CreditCard, end: false },
];

const futureAdminNav = [
  { label: 'Categories', icon: Tag },
  { label: 'Customers', icon: Users },
  { label: 'Reviews', icon: Star },
  { label: 'Coupons', icon: Ticket },
  { label: 'Inventory', icon: Warehouse },
  { label: 'Reports', icon: BarChart3 },
  { label: 'Settings', icon: Settings },
];

export interface AdminLayoutProps {
  title?: string;
  children?: ReactNode;
}

/**
 * Admin portal layout matching the Stitch `admin_dashboard` shell.
 * Phase 06 activates Dashboard, Products, and Add Product backed by live Supabase RLS.
 * Remaining modules remain clearly labeled as Phase 10 placeholders.
 */
export function AdminLayout({ title = 'Product Management', children }: AdminLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  const renderNavContent = (inDrawer: boolean) => (
    <nav
      aria-label="Admin navigation"
      className="flex flex-1 flex-col gap-gutter-xs overflow-y-auto p-gutter-md"
    >
      {activeAdminNav.map(({ label, to, icon: Icon, end }) => {
        const link = (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change',
                isActive
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-on-surface hover:bg-surface-container-low hover:text-primary'
              )
            }
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        );
        return inDrawer ? (
          <DrawerClose key={to} asChild>
            {link}
          </DrawerClose>
        ) : (
          link
        );
      })}

      <div className="mt-gutter-md border-t border-outline-variant pt-gutter-md">
        <p className="mb-gutter-xs px-gutter-md font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
          Coming in Phase 10
        </p>
        {futureAdminNav.map(({ label, icon: Icon }) => (
          <span
            key={label}
            aria-disabled="true"
            className="flex items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface-variant/60"
          >
            <Icon className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{label}</span>
          </span>
        ))}
      </div>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface text-on-surface">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden border-r border-outline-variant bg-surface-bright lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col">
        <div className="flex items-center gap-gutter-sm border-b border-outline-variant px-gutter-lg py-gutter-lg">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
            <Gem className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block truncate font-headline text-title-md text-on-surface">
              {BRAND.name}
            </span>
            <span className="block font-label text-label-sm text-on-surface-variant">
              Admin Portal
            </span>
          </div>
        </div>
        {renderNavContent(false)}
        <div className="flex flex-col gap-gutter-xs border-t border-outline-variant p-gutter-md">
          <Link
            to={ROUTES.home}
            className="flex items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
          >
            <Store className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>View Storefront</span>
          </Link>
          {user && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm text-left font-label text-label-lg text-error hover:bg-error-container cursor-pointer"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-outline-variant bg-surface-bright">
          <div className="flex items-center justify-between gap-gutter-md px-gutter-md py-gutter-md lg:px-gutter-xl">
            <div className="flex min-w-0 items-center gap-gutter-sm">
              <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
                <DrawerTrigger asChild>
                  <IconButton aria-label="Open admin menu" className="lg:hidden">
                    <Menu className="h-5 w-5" strokeWidth={1.5} />
                  </IconButton>
                </DrawerTrigger>
                <DrawerContent side="left">
                  <DrawerHeader>
                    <DrawerTitle>{BRAND.name}</DrawerTitle>
                    <DrawerDescription>Admin Portal</DrawerDescription>
                  </DrawerHeader>
                  {renderNavContent(true)}
                  <div className="border-t border-outline-variant p-gutter-md">
                    <DrawerClose asChild>
                      <Link
                        to={ROUTES.home}
                        className="flex items-center gap-gutter-sm rounded-lg px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface-variant hover:bg-surface-container-low"
                      >
                        <Store className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                        <span>View Storefront</span>
                      </Link>
                    </DrawerClose>
                  </div>
                </DrawerContent>
              </Drawer>
              <h1 className="truncate font-headline text-headline-sm text-on-surface">{title}</h1>
            </div>
            {user?.email && (
              <span className="hidden max-w-[240px] truncate rounded-full bg-surface-container-low px-gutter-sm py-gutter-xs font-label text-label-sm text-on-surface-variant sm:inline-flex">
                {user.email}
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-gutter-md lg:p-gutter-xl">{children ?? <Outlet />}</main>
      </div>
    </div>
  );
}
