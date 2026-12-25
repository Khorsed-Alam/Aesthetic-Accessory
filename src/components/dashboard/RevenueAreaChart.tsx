import { useId, useMemo, useState } from 'react';
import { formatDashboardCurrency, formatNum } from '@/lib/dashboard-i18n';
import type { DashboardLocale } from '@/stores/dashboard-prefs.store';

export interface RevenuePoint {
  key: string;
  label: string;
  revenue: number;
  orders: number;
}

export interface RevenueAreaChartProps {
  data: RevenuePoint[];
  locale: DashboardLocale;
  emptyLabel: string;
  ordersLabel: string;
}

const CHART_W = 680;
const CHART_H = 220;
const PAD_LEFT = 58;
const PAD_RIGHT = 18;
const PAD_TOP = 18;
const PAD_BOTTOM = 34;

/**
 * Lightweight responsive SVG revenue area/line chart using project theme CSS variables.
 * Supports smooth path draw-in animation, dark/light theme adaptation, and hover/focus tooltips.
 */
export function RevenueAreaChart({ data, locale, emptyLabel, ordersLabel }: RevenueAreaChartProps) {
  const gradId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const hasRevenue = data.some((d) => d.revenue > 0 || d.orders > 0);
  const maxVal = useMemo(() => {
    const rawMax = Math.max(...data.map((d) => d.revenue), 0);
    if (rawMax <= 0) return 1000;
    const mag = Math.pow(10, Math.floor(Math.log10(rawMax)));
    return Math.ceil((rawMax * 1.15) / mag) * mag;
  }, [data]);

  const innerW = CHART_W - PAD_LEFT - PAD_RIGHT;
  const innerH = CHART_H - PAD_TOP - PAD_BOTTOM;

  const points = useMemo(() => {
    if (data.length === 0) return [];
    const stepX = data.length > 1 ? innerW / (data.length - 1) : 0;
    return data.map((d, i) => ({
      ...d,
      x: data.length === 1 ? PAD_LEFT + innerW / 2 : PAD_LEFT + i * stepX,
      y: PAD_TOP + innerH - (d.revenue / maxVal) * innerH,
    }));
  }, [data, innerW, innerH, maxVal]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0) return '';
    const baseY = (PAD_TOP + innerH).toFixed(1);
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [linePath, points, innerH]);

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const labelStride = Math.max(1, Math.ceil(points.length / 7));
  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;

  if (!hasRevenue) {
    return (
      <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low/40 px-4 text-center">
        <p className="font-body text-body-md text-on-surface-variant">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        role="img"
        aria-label="Revenue trend chart"
        className="h-auto w-full select-none overflow-visible"
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines + Y-axis labels */}
        {gridTicks.map((ratio) => {
          const y = PAD_TOP + innerH * (1 - ratio);
          return (
            <g key={ratio}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={CHART_W - PAD_RIGHT}
                y2={y}
                stroke="var(--outline-variant)"
                strokeDasharray={ratio === 0 ? undefined : '3 4'}
                strokeOpacity={ratio === 0 ? 0.9 : 0.55}
              />
              <text
                x={PAD_LEFT - 10}
                y={y + 4}
                textAnchor="end"
                fill="var(--on-surface-variant)"
                className="font-mono text-[10px]"
              >
                {formatDashboardCurrency(maxVal * ratio, locale, true)}
              </text>
            </g>
          );
        })}

        {/* Area fill */}
        <path d={areaPath} fill={`url(#${gradId})`} className="aa-dash-area" />

        {/* Trend stroke */}
        <path
          d={linePath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="aa-dash-line"
        />

        {/* Hover guideline */}
        {activePoint && (
          <line
            x1={activePoint.x}
            y1={PAD_TOP}
            x2={activePoint.x}
            y2={PAD_TOP + innerH}
            stroke="var(--primary)"
            strokeDasharray="3 3"
            strokeOpacity="0.5"
          />
        )}

        {/* X-axis labels */}
        {points.map((p, i) =>
          i % labelStride === 0 || i === points.length - 1 ? (
            <text
              key={p.key}
              x={p.x}
              y={CHART_H - 10}
              textAnchor="middle"
              fill="var(--on-surface-variant)"
              className="font-label text-[10px]"
            >
              {p.label}
            </text>
          ) : null
        )}

        {/* Interactive nodes & hit zones */}
        {points.map((p, i) => {
          const isActive = hoveredIdx === i;
          return (
            <g
              key={`pt-${p.key}`}
              tabIndex={0}
              role="button"
              aria-label={`${p.label}: ${formatDashboardCurrency(p.revenue, locale)}, ${formatNum(p.orders, locale)} ${ordersLabel}`}
              onMouseEnter={() => setHoveredIdx(i)}
              onFocus={() => setHoveredIdx(i)}
              onBlur={() => setHoveredIdx(null)}
              className="cursor-pointer focus:outline-none"
            >
              <rect
                x={p.x - Math.max(12, innerW / Math.max(points.length, 1) / 2)}
                y={PAD_TOP}
                width={Math.max(24, innerW / Math.max(points.length, 1))}
                height={innerH}
                fill="transparent"
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={isActive ? 5.5 : 3.2}
                fill={isActive ? 'var(--primary)' : 'var(--surface-bright)'}
                stroke="var(--primary)"
                strokeWidth="2"
                className="transition-all duration-150"
              />
            </g>
          );
        })}
      </svg>

      {/* Dynamic floating tooltip */}
      {activePoint && (
        <div
          style={{
            left: `${Math.min(82, Math.max(18, (activePoint.x / CHART_W) * 100))}%`,
            top: '6px',
          }}
          className="pointer-events-none absolute -translate-x-1/2 rounded-xl border border-outline-variant bg-surface-bright px-3 py-1.5 shadow-[var(--shadow-card-hover)] transition-all duration-150"
        >
          <p className="font-label text-[10px] uppercase tracking-wider text-on-surface-variant">
            {activePoint.label}
          </p>
          <p className="font-mono text-label-md font-semibold text-primary tabular-nums">
            {formatDashboardCurrency(activePoint.revenue, locale)}
          </p>
          <p className="font-label text-[10px] text-on-surface-variant">
            {formatNum(activePoint.orders, locale)} {ordersLabel}
          </p>
        </div>
      )}
    </div>
  );
}
