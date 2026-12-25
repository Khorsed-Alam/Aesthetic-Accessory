export function TableSkeletonRows({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <tr key={rIdx} className="border-t border-outline-variant/60">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <td key={cIdx} className="px-4 py-3.5">
              <div
                style={{ animationDelay: `${(rIdx * cols + cIdx) * 20}ms` }}
                className="aa-dash-shimmer h-4 w-full max-w-[110px] rounded-md"
              />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function ChartSkeleton() {
  return <div className="aa-dash-shimmer h-[220px] w-full rounded-xl" />;
}
