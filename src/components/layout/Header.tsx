import { useState } from 'react';
import {
  Gem,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  User,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Container } from '@/components/layout/Container';
import { SearchBar } from '@/components/product/SearchBar';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { IconButton } from '@/components/ui/icon-button';
import { useAuth } from '@/hooks/useAuth';
import { useIsStaff } from '@/hooks/useCatalog';
import { BRAND, PRIMARY_NAV_ITEMS, ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';

export interface HeaderProps {
  wishlistCount?: number;
  cartCount?: number;
  announcementText?: string;
}

export function Header({
  wishlistCount = 0,
  cartCount = 0,
  announcementText = BRAND.announcement,
}: HeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const { user, profile, isAuthenticated, signOut } = useAuth();
  const { data: isStaff } = useIsStaff();

  const handleLogout = async () => {
    await signOut();
    navigate(ROUTES.login, { replace: true });
  };

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Account';

  const handleSearch = (query: string) => {
    setSearchOpen(false);
    if (query) {
      navigate(`${ROUTES.search}?q=${encodeURIComponent(query)}`);
    } else {
      navigate(ROUTES.search);
    }
  };

  return (
    <>
      {/* Stitch Announcement Bar — Seamless Marquee */}
      <div className="aa-announcement-bar overflow-hidden border-b border-outline-variant bg-primary-container py-gutter-sm text-on-primary-container">
        <p className="sr-only">{announcementText}</p>
        <div className="aa-announcement-track" aria-hidden="true">
          {[0, 1].map((half) => (
            <div
              key={half}
              className={cn('flex shrink-0 items-center', half === 1 && 'aa-announcement-dup')}
            >
              {[0, 1, 2, 3].map((idx) => (
                <span
                  key={idx}
                  className={cn(
                    'flex shrink-0 items-center gap-6 px-3 font-label text-label-md whitespace-nowrap text-on-primary-container',
                    (half > 0 || idx > 0) && 'aa-announcement-dup'
                  )}
                >
                  <span>{announcementText}</span>
                  <span
                    className={cn(
                      'text-[10px] text-primary/65',
                      half === 0 && idx === 0 && 'aa-announcement-dup'
                    )}
                  >
                    ✦
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Stitch Sticky Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-outline-variant bg-surface">
        <Container className="flex items-center justify-between gap-gutter-xs px-3 py-gutter-sm sm:gap-gutter-md sm:px-gutter-md sm:py-gutter-md lg:gap-3 lg:px-gutter-md xl:gap-gutter-md xl:px-gutter-xl">
          {/* Mobile Menu Trigger & Brand Logo */}
          <div className="flex min-w-0 items-center gap-1 sm:gap-gutter-sm">
            <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <DrawerTrigger asChild>
                <IconButton
                  aria-label="Open navigation menu"
                  aria-expanded={mobileMenuOpen}
                  className="h-8 w-8 sm:h-10 sm:w-10 lg:hidden"
                >
                  <Menu className="h-5 w-5" strokeWidth={1.5} />
                </IconButton>
              </DrawerTrigger>
              <DrawerContent side="left">
                <DrawerHeader>
                  <DrawerTitle>{BRAND.name}</DrawerTitle>
                  <DrawerDescription>{BRAND.taglineEn}</DrawerDescription>
                </DrawerHeader>
                <nav
                  aria-label="Mobile navigation"
                  className="flex flex-1 flex-col gap-gutter-xs p-gutter-md overflow-y-auto"
                >
                  {PRIMARY_NAV_ITEMS.map((item) => (
                    <DrawerClose key={item.to} asChild>
                      <NavLink
                        to={item.to}
                        end={item.to === ROUTES.home}
                        className={({ isActive }) =>
                          cn(
                            'rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg transition-colors duration-state-change',
                            isActive
                              ? 'bg-surface-container-low text-primary'
                              : 'text-on-surface hover:bg-surface-container-low hover:text-primary'
                          )
                        }
                      >
                        {item.label}
                      </NavLink>
                    </DrawerClose>
                  ))}
                  <div className="mt-gutter-md border-t border-outline-variant pt-gutter-md flex flex-col gap-gutter-xs">
                    {isAuthenticated ? (
                      <>
                        <DrawerClose asChild>
                          <Link
                            to={ROUTES.account}
                            className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface hover:bg-surface-container-low hover:text-primary"
                          >
                            My Account ({displayName})
                          </Link>
                        </DrawerClose>
                        <DrawerClose asChild>
                          <Link
                            to={ROUTES.orders}
                            className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface hover:bg-surface-container-low hover:text-primary"
                          >
                            My Orders
                          </Link>
                        </DrawerClose>
                        <DrawerClose asChild>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="rounded-DEFAULT px-gutter-md py-gutter-sm text-left font-label text-label-lg text-error hover:bg-error-container cursor-pointer"
                          >
                            Logout
                          </button>
                        </DrawerClose>
                      </>
                    ) : (
                      <>
                        <DrawerClose asChild>
                          <Link
                            to={ROUTES.login}
                            className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface hover:bg-surface-container-low hover:text-primary"
                          >
                            Login
                          </Link>
                        </DrawerClose>
                        <DrawerClose asChild>
                          <Link
                            to={ROUTES.register}
                            className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg text-primary hover:bg-surface-container-low"
                          >
                            Create Account
                          </Link>
                        </DrawerClose>
                      </>
                    )}
                    <DrawerClose asChild>
                      <Link
                        to={ROUTES.wishlist}
                        className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-lg text-on-surface hover:bg-surface-container-low hover:text-primary"
                      >
                        Wishlist
                      </Link>
                    </DrawerClose>
                    <DrawerClose asChild>
                      <Link
                        to={ROUTES.designSystem}
                        className="rounded-DEFAULT px-gutter-md py-gutter-sm font-label text-label-md text-on-surface-variant hover:bg-surface-container-low hover:text-primary"
                      >
                        Design System Preview
                      </Link>
                    </DrawerClose>
                  </div>
                </nav>
              </DrawerContent>
            </Drawer>

            <Link
              to={ROUTES.home}
              onClick={() => setSearchOpen(false)}
              className="flex min-w-0 shrink-0 items-center gap-1.5 rounded-sm sm:gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary min-[360px]:inline-flex sm:h-8 sm:w-8">
                <Gem className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="truncate whitespace-nowrap font-headline text-[14px] leading-tight tracking-tight text-on-surface min-[390px]:text-[16px] sm:text-title-lg lg:text-[16px] xl:text-title-lg">
                {BRAND.name}
              </span>
            </Link>
          </div>

          {/* Desktop Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-3 lg:flex xl:gap-gutter-lg"
          >
            {PRIMARY_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === ROUTES.home}
                onClick={() => setSearchOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap pb-gutter-xs font-label text-[13px] transition-colors duration-state-change xl:text-label-lg',
                    isActive
                      ? 'border-b-2 border-primary text-primary'
                      : 'text-on-surface hover:text-primary'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Utility Icons */}
          <div className="flex shrink-0 items-center gap-0 sm:gap-gutter-xs">
            <IconButton
              aria-label="Search products"
              aria-expanded={searchOpen}
              className="h-8 w-8 sm:h-10 sm:w-10"
              onClick={() => setSearchOpen((prev) => !prev)}
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
            </IconButton>

            <IconButton
              asChild
              aria-label="Wishlist"
              badgeCount={wishlistCount}
              className="h-8 w-8 sm:h-10 sm:w-10"
            >
              <Link to={ROUTES.wishlist} onClick={() => setSearchOpen(false)}>
                <Heart className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
              </Link>
            </IconButton>

            {isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="relative inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-outline-variant bg-surface-bright text-on-surface transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:w-10 cursor-pointer"
                  >
                    {profile?.avatar_url ? (
                      <img
                        src={profile.avatar_url}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <User className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="truncate font-title text-title-md text-on-surface">
                    {displayName}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.account}>
                      <LayoutDashboard className="h-4 w-4" strokeWidth={1.5} />
                      <span>Dashboard</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.accountProfile}>
                      <User className="h-4 w-4" strokeWidth={1.5} />
                      <span>My Profile</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.orders}>
                      <ShoppingBag className="h-4 w-4" strokeWidth={1.5} />
                      <span>My Orders</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.accountAddresses}>
                      <MapPin className="h-4 w-4" strokeWidth={1.5} />
                      <span>Saved Addresses</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={ROUTES.accountSettings}>
                      <Settings className="h-4 w-4" strokeWidth={1.5} />
                      <span>Settings</span>
                    </Link>
                  </DropdownMenuItem>
                  {isStaff && (
                    <DropdownMenuItem asChild>
                      <Link to={ROUTES.adminProducts}>
                        <Package className="h-4 w-4" strokeWidth={1.5} />
                        <span>Admin Products</span>
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => {
                      void handleLogout();
                    }}
                    className="text-error focus:bg-error-container focus:text-error"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.5} />
                    <span>Logout</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <IconButton
                asChild
                aria-label="Sign in or My Account"
                className="h-8 w-8 sm:h-10 sm:w-10"
              >
                <Link to={ROUTES.login} onClick={() => setSearchOpen(false)}>
                  <User className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
                </Link>
              </IconButton>
            )}

            <IconButton
              asChild
              aria-label="Shopping Cart"
              badgeCount={cartCount}
              className="h-8 w-8 sm:h-10 sm:w-10"
            >
              <Link to={ROUTES.cart} onClick={() => setSearchOpen(false)}>
                <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.5} />
              </Link>
            </IconButton>
          </div>
        </Container>

        {/* Expandable Search Panel */}
        {searchOpen && (
          <div className="border-t border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md lg:px-gutter-xl">
            <div className="mx-auto max-w-2xl">
              <SearchBar onSearch={handleSearch} />
            </div>
          </div>
        )}
      </header>
    </>
  );
}
