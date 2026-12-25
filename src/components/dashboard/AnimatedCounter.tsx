import { useEffect, useRef, useState } from 'react';
import { formatDashboardCurrency, formatNum } from '@/lib/dashboard-i18n';
import type { DashboardLocale } from '@/stores/dashboard-prefs.store';

export interface AnimatedCounterProps {
  value: number;
  locale?: DashboardLocale;
  isCurrency?: boolean;
  durationMs?: number;
  className?: string;
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Smooth ease-out cubic number counter using requestAnimationFrame.
 * Automatically honors `prefers-reduced-motion` and EN/BN digit formatting.
 */
export function AnimatedCounter({
  value,
  locale = 'en',
  isCurrency = false,
  durationMs = 700,
  className,
}: AnimatedCounterProps) {
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState<number>(() => (prefersReducedMotion() ? safeTarget : 0));
  const prevValueRef = useRef<number>(prefersReducedMotion() ? safeTarget : 0);

  useEffect(() => {
    const startVal = prevValueRef.current;
    prevValueRef.current = safeTarget;

    if (prefersReducedMotion() || durationMs <= 0 || startVal === safeTarget) {
      const frame = window.requestAnimationFrame(() => setDisplay(safeTarget));
      return () => window.cancelAnimationFrame(frame);
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (safeTarget - startVal) * eased);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(safeTarget);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [safeTarget, durationMs]);

  const formatted = isCurrency
    ? formatDashboardCurrency(display, locale)
    : formatNum(Math.round(display), locale);

  return <span className={className}>{formatted}</span>;
}
