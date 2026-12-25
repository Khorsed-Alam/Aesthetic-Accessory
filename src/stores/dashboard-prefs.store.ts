import { create } from 'zustand';

export type DashboardTheme = 'light' | 'dark';
export type DashboardLocale = 'en' | 'bn';

const THEME_KEY = 'aa-theme-v1';
const LOCALE_KEY = 'aa-lang-v1';
const SIDEBAR_KEY = 'aa-admin-sidebar-collapsed-v1';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota/privacy restrictions
  }
}

function getInitialTheme(): DashboardTheme {
  const stored = readStorage(THEME_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return 'light';
}

function getInitialLocale(): DashboardLocale {
  const stored = readStorage(LOCALE_KEY);
  if (stored === 'bn' || stored === 'en') return stored;
  return 'en';
}

function getInitialSidebarCollapsed(): boolean {
  return readStorage(SIDEBAR_KEY) === '1';
}

export function applyThemeClass(theme: DashboardTheme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

interface DashboardPrefsState {
  theme: DashboardTheme;
  locale: DashboardLocale;
  sidebarCollapsed: boolean;
  setTheme: (theme: DashboardTheme) => void;
  toggleTheme: () => void;
  setLocale: (locale: DashboardLocale) => void;
  toggleLocale: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebarCollapsed: () => void;
}

export const useDashboardPrefs = create<DashboardPrefsState>((set, get) => ({
  theme: getInitialTheme(),
  locale: getInitialLocale(),
  sidebarCollapsed: getInitialSidebarCollapsed(),
  setTheme: (theme) => {
    writeStorage(THEME_KEY, theme);
    applyThemeClass(theme);
    set({ theme });
  },
  toggleTheme: () => {
    const next: DashboardTheme = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next);
  },
  setLocale: (locale) => {
    writeStorage(LOCALE_KEY, locale);
    set({ locale });
  },
  toggleLocale: () => {
    const next: DashboardLocale = get().locale === 'en' ? 'bn' : 'en';
    get().setLocale(next);
  },
  setSidebarCollapsed: (collapsed) => {
    writeStorage(SIDEBAR_KEY, collapsed ? '1' : '0');
    set({ sidebarCollapsed: collapsed });
  },
  toggleSidebarCollapsed: () => {
    get().setSidebarCollapsed(!get().sidebarCollapsed);
  },
}));
