import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { BRAND } from '@/lib/constants';
import { cn } from '@/lib/utils';

const SESSION_STORAGE_KEY = 'aa-splash-seen-v1';
const DEFAULT_MIN_DURATION_MS = 3350;
const REDUCED_MOTION_DURATION_MS = 320;
const EXIT_TRANSITION_MS = 550;
const REDUCED_MOTION_EXIT_MS = 200;
const INIT_SAFETY_TIMEOUT_MS = 4000;

const BYPASS_EXACT_PATHS = new Set(['/auth/callback', '/reset-password', '/verify-email']);

export interface SplashScreenProps {
  /** Override automatic once-per-session & route bypass behavior (useful for previews/QA). */
  forceShow?: boolean;
  /** Minimum display duration in ms before starting the exit transition. */
  minDurationMs?: number;
  /** Brand tagline shown below the stacked wordmark. */
  tagline?: string;
  /** Callback fired after the exit transition finishes and the overlay unmounts. */
  onComplete?: () => void;
}

function shouldBypassSplashForPath(pathname: string): boolean {
  if (pathname.startsWith('/payment/')) return true;
  return BYPASS_EXACT_PATHS.has(pathname);
}

function hasSeenSplashThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function markSplashSeenThisSession(): void {
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, '1');
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

function shouldShowInitially(forceShow: boolean): boolean {
  if (forceShow) return true;
  if (typeof window === 'undefined') return false;
  if (shouldBypassSplashForPath(window.location.pathname)) return false;
  return !hasSeenSplashThisSession();
}

/**
 * Faceted minimal gemstone emblem preserving Aesthetic Accessory's brand identity
 * and exact Stitch palette tokens at editorial splash scale.
 */
function GemstoneLogoMark() {
  return (
    <div className="aa-splash-logo relative flex h-20 w-20 items-center justify-center sm:h-24 sm:w-24">
      {/* Outer engraved rose-gold hairline halo */}
      <span
        aria-hidden="true"
        className="absolute inset-0 rounded-full border border-rose-gold/35 bg-surface-bright/75 shadow-[var(--shadow-ambient)]"
      />
      {/* Delicate inner blush medallion ring */}
      <span
        aria-hidden="true"
        className="absolute inset-[7px] rounded-full border border-primary/15 bg-gradient-to-br from-surface-bright via-light-pink/55 to-soft-blush-pink/45"
      />
      {/* Signature faceted diamond SVG */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="relative z-10 h-10 w-10 sm:h-11 sm:w-11"
      >
        <path
          d="M19 16H45L56 29L32 52L8 29L19 16Z"
          fill="url(#aa-gem-fill)"
          stroke="var(--primary)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M8 29H56"
          stroke="var(--primary)"
          strokeWidth="1.15"
          strokeLinecap="round"
          strokeOpacity="0.58"
        />
        <path
          d="M19 16L25 29L32 52M45 16L39 29L32 52"
          stroke="var(--rose-gold)"
          strokeWidth="1.15"
          strokeLinejoin="round"
          strokeOpacity="0.72"
        />
        <path
          d="M25 29L32 16L39 29"
          stroke="var(--primary)"
          strokeWidth="1.1"
          strokeLinejoin="round"
          strokeOpacity="0.42"
        />
        <defs>
          <linearGradient
            id="aa-gem-fill"
            x1="12"
            y1="14"
            x2="50"
            y2="52"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--surface-bright)" />
            <stop offset="50%" stopColor="var(--light-pink)" />
            <stop offset="100%" stopColor="var(--soft-blush-pink)" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Premium 6-scene luxury editorial splash screen shown once per browser session.
 * Renders as a fixed overlay so React Router, Supabase Auth, and store sync initialize
 * cleanly in parallel without layout shifts or route interference.
 * Automatically bypassed on payment return and auth callback routes.
 */
export function SplashScreen({
  forceShow = false,
  minDurationMs,
  tagline = BRAND.splashTagline,
  onComplete,
}: SplashScreenProps) {
  const { isLoading: isAuthLoading } = useAuth();
  const [shouldRender, setShouldRender] = useState<boolean>(() => shouldShowInitially(forceShow));
  const [isExiting, setIsExiting] = useState(false);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  const [safetyTimedOut, setSafetyTimedOut] = useState(false);

  const reducedMotion = shouldRender ? prefersReducedMotion() : false;
  const effectiveMinDuration =
    minDurationMs ?? (reducedMotion ? REDUCED_MOTION_DURATION_MS : DEFAULT_MIN_DURATION_MS);
  const effectiveExitDuration = reducedMotion ? REDUCED_MOTION_EXIT_MS : EXIT_TRANSITION_MS;

  useEffect(() => {
    if (!shouldRender) return;

    const minTimer = window.setTimeout(() => {
      setMinTimeElapsed(true);
    }, effectiveMinDuration);

    const safetyTimer = window.setTimeout(() => {
      setSafetyTimedOut(true);
    }, INIT_SAFETY_TIMEOUT_MS);

    let active = true;
    const readyPromise =
      typeof document !== 'undefined' && 'fonts' in document && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    readyPromise
      .then(() => {
        if (active) setFontsReady(true);
      })
      .catch(() => {
        if (active) setFontsReady(true);
      });

    return () => {
      active = false;
      window.clearTimeout(minTimer);
      window.clearTimeout(safetyTimer);
    };
  }, [shouldRender, effectiveMinDuration]);

  const isInitComplete = safetyTimedOut || (!isAuthLoading && fontsReady);

  useEffect(() => {
    if (!shouldRender || isExiting || !minTimeElapsed || !isInitComplete) return;

    const frame = window.requestAnimationFrame(() => {
      setIsExiting(true);
    });

    if (!forceShow) {
      markSplashSeenThisSession();
    }

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [shouldRender, isExiting, minTimeElapsed, isInitComplete, forceShow]);

  useEffect(() => {
    if (!shouldRender || !isExiting) return;

    const unmountTimer = window.setTimeout(() => {
      setShouldRender(false);
      onComplete?.();
    }, effectiveExitDuration);

    return () => {
      window.clearTimeout(unmountTimer);
    };
  }, [shouldRender, isExiting, effectiveExitDuration, onComplete]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label={`${BRAND.name} — ${tagline}`}
      data-testid="splash-screen"
      data-state={isExiting ? 'exiting' : 'visible'}
      style={{
        backgroundColor: '#fffafc',
      }}
      className={cn(
        'aa-splash-bg fixed inset-0 z-[100] flex h-dvh w-full flex-col items-center justify-center overflow-hidden px-6 text-center',
        isExiting && 'aa-splash-exiting'
      )}
    >
      {/* Scene 1 — Minimalist radial light veil */}
      <div
        aria-hidden="true"
        className="aa-splash-halo pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% 42%, rgba(248, 215, 227, 0.5) 0%, rgba(252, 234, 240, 0.34) 42%, transparent 74%), radial-gradient(circle at 76% 78%, rgba(230, 201, 168, 0.22) 0%, transparent 52%), radial-gradient(circle at 22% 22%, rgba(230, 201, 168, 0.14) 0%, transparent 48%)',
        }}
      />

      {/* Delicate luxury editorial hairline frame */}
      <div
        aria-hidden="true"
        className="aa-splash-frame pointer-events-none absolute inset-4 rounded-2xl border border-rose-gold/20 sm:inset-6"
      />

      {/* Main Centered Luxury Brand Lockup */}
      <div className="relative z-10 flex w-full max-w-lg flex-col items-center px-2">
        {/* Scene 2 — Signature Gemstone Emblem */}
        <GemstoneLogoMark />

        {/* Subtle editorial divider rule */}
        <div
          aria-hidden="true"
          className="aa-splash-rule mt-6 h-px w-14 sm:mt-7 sm:w-16"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(197, 139, 133, 0.85) 50%, transparent 100%)',
          }}
        />

        {/* Scene 3 — Stacked Editorial Wordmark (<p> avoids duplicating page <h1>) */}
        <div className="mt-5 flex max-w-full flex-col items-center gap-1.5 sm:mt-6 sm:gap-2">
          <div className="overflow-hidden pb-0.5">
            <p className="aa-splash-word-1 pl-[0.22em] font-display text-[26px] font-semibold uppercase leading-[1.12] tracking-[0.22em] text-on-surface min-[390px]:pl-[0.26em] min-[390px]:text-[32px] min-[390px]:tracking-[0.26em] sm:pl-[0.3em] sm:text-[44px] sm:tracking-[0.3em]">
              Aesthetic
            </p>
          </div>
          <div className="overflow-hidden pb-0.5">
            <p className="aa-splash-word-2 pl-[0.34em] font-display text-[17px] font-medium uppercase leading-[1.18] tracking-[0.34em] text-primary min-[390px]:pl-[0.38em] min-[390px]:text-[21px] min-[390px]:tracking-[0.38em] sm:pl-[0.42em] sm:text-[26px] sm:tracking-[0.42em]">
              Accessory
            </p>
          </div>
        </div>

        {/* Scene 4 — Refined Secondary Tagline */}
        <p className="aa-splash-tagline mt-4 font-body text-[12px] font-normal tracking-[0.14em] text-secondary min-[390px]:text-[13px] sm:mt-5 sm:text-[15px]">
          {tagline}
        </p>

        {/* Scene 5 — Minimal Horizontal Progress Fill Line */}
        <div
          aria-hidden="true"
          className="aa-splash-progress-wrap mt-8 h-[1.5px] w-40 overflow-hidden rounded-full bg-primary/15 sm:mt-9 sm:w-52"
        >
          <div
            className="aa-splash-progress-fill h-full w-full rounded-full"
            style={{
              background: 'linear-gradient(90deg, #c58b85 0%, #9d3c60 58%, #e6c9a8 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
