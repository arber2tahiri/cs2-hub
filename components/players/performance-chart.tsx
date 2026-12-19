import { formatRating } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PerformancePoint = {
  label: string;
  value: number | null;
  detail?: string;
};

/** Lightweight CSS chart built only from provider-supplied rating values. */
export function PerformanceChart({ points }: { points: PerformancePoint[] }) {
  const values = points.map((point) => point.value).filter((value): value is number => value !== null);
  const max = Math.max(1.2, ...values);

  return (
    <section className="panel p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-ink">Rating trend</h3>
          <p className="mt-1 text-[11px] text-muted">Verified map ratings from the stats provider</p>
        </div>
        <span className="rounded-md border border-line bg-elevated px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-muted">
          Last {points.length} maps
        </span>
      </div>

      <div className="mt-5 flex h-40 items-end gap-2" role="img" aria-label="Recent rating trend chart">
        {points.map((point, index) => {
          const value = point.value;
          const height = value === null ? 4 : Math.max(6, Math.min(100, (value / max) * 100));
          return (
            <div key={`${point.label}-${index}`} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2">
              <div
                title={point.detail ?? `${point.label}: ${formatRating(value)}`}
                className={cn(
                  "w-full rounded-t-sm border-x border-t transition-all duration-300",
                  value === null
                    ? "border-line bg-elevated/60"
                    : value >= 1
                      ? "border-accent/50 bg-accent/70"
                      : "border-live/40 bg-live/50",
                )}
                style={{ height: `${height}%` }}
              />
              <span className="truncate text-center text-[9px] font-semibold uppercase text-muted" title={point.label}>
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
