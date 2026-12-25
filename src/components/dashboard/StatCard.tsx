import type { LucideIcon } from 'lucide-react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AnimatedCounter } from '@/components/dashboard/AnimatedCounter';
import { formatNum } from '@/lib/dashboard-i18n';
import { cn } from '@/lib/utils';
import type { DashboardLocale } from '@/stores/dashboard-prefs.store';

export interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  locale?: DashboardLocale;
  isCurrency?: boolean;
  /** Percentage delta vs previous period; pass `null` when prior data does not exist. */
  deltaPercent?: number | null;
  comparisonLabel?: string;
  hint?: string;
  tone?: 'primary' | 'success' | 'warning' | 'error' | 'secondary';
  loading?: boolean;
  delayIndex?: number;
  to?: string;
}

const toneIconStyles: Record<NonNullable<StatCardProps['tone']>, string> = {
  primary: 'bg-primary-container text-primary',
  success: 'bg-success/15 text-success',
  warning: 'bg-warning-container text-warning',
  error: 'bg-error/15 text-error',
  secondary: 'bg-secondary-container text-secondary',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  locale = 'en',
  isCurrency = false,
  deltaPercent = null,
  comparisonLabel,
  hint,
  tone = 'primary',
  loading = false,
  delayIndex = 0,
  to,
}: StatCardProps) {
  const showDelta = typeof deltaPercent === 'number' && Number.isFinite(deltaPercent);
  const isPositive = showDelta && deltaPercent > 0;
  const isNegative = showDelta && deltaPercent < 0;

  const content = (
    <div
      style={{ animationDelay: `${Math.min(delayIndex * 55, 330)}ms` }}
      className={cn(
        'aa-dash-card flex h-full flex-col justify-between gap-3 rounded-2xl border border-outline-variant bg-surface-bright p-4 shadow-[var(--shadow-ambient)] sm:p-5',
        to && 'cursor-pointer hover:border-primary/50'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-label text-label-md text-on-surface-variant">{label}</span>
        <span
          className={cn(
            'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
            toneIconStyles[tone]
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </div>

      {loading ? (
        <div className="space-y-2">
          <div className="aa-dash-shimmer h-7 w-24 rounded-md" />
          <div className="aa-dash-shimmer h-3.5 w-32 rounded-md" />
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="font-headline text-[24px] leading-tight font-semibold text-on-surface tabular-nums sm:text-[26px]">
            <AnimatedCounter value={value} locale={locale} isCurrency={isCurrency} />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {showDelta ? (
              <span
                className={cn(
                  'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-label text-[11px] font-medium tabular-nums',
                  isPositive
                    ? 'bg-success/15 text-success'
                    : isNegative
                      ? 'bg-error/15 text-error'
                      : 'bg-surface-container-low text-on-surface-variant'
                )}
              >
                {isPositive ? (
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                ) : isNegative ? (
                  <ArrowDownRight className="h-3 w-3" aria-hidden="true" />
                ) : (
                  <Minus className="h-3 w-3" aria-hidden="true" />
                )}
                <span>
                  {isPositive ? '+' : ''}
                  {formatNum(Math.round(deltaPercent * 10) / 10, locale)}%
                </span>
              </span>
            ) : null}
            {(comparisonLabel || hint) && (
              <span className="font-label text-[11px] text-on-surface-variant">
                {showDelta ? comparisonLabel : hint}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="group block h-full rounded-2xl focus-visible:outline-primary">
        {content}
      </Link>
    );
  }
  return <div className="group h-full">{content}</div>;
}
