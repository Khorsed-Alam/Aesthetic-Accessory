import { cn } from '@/lib/utils';

export interface MiniBarItem {
  key: string;
  label: string;
  value: number;
  displayValue: string;
  colorClass?: string;
}

export interface MiniBarChartProps {
  items: MiniBarItem[];
  emptyLabel: string;
}

/**
 * Animated horizontal bar breakdown chart for statuses, payment gateways, and top products.
 */
export function MiniBarChart({ items, emptyLabel }: MiniBarChartProps) {
  const maxValue = Math.max(...items.map((i) => i.value), 0);

  if (items.length === 0 || maxValue <= 0) {
    return (
      <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-outline-variant bg-surface-container-low/40 px-4 text-center">
        <p className="font-body text-body-md text-on-surface-variant">{emptyLabel}</p>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {items.map((item, idx) => {
        const pct = maxValue > 0 ? Math.max(4, (item.value / maxValue) * 100) : 0;
        return (
          <li key={item.key} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-label text-label-md text-on-surface">
                {item.label}
              </span>
              <span className="shrink-0 font-mono text-label-sm font-medium text-on-surface-variant tabular-nums">
                {item.displayValue}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-low">
              <div
                style={{
                  width: `${pct}%`,
                  animationDelay: `${idx * 70}ms`,
                }}
                className={cn(
                  'aa-dash-bar-fill h-full rounded-full',
                  item.colorClass ?? 'bg-primary'
                )}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
