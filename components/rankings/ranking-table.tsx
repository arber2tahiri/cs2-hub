import Link from "next/link";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { EntityImage } from "@/components/ui/entity-image";
import { cn } from "@/lib/utils";

export type RankingRow = {
  rank: number;
  points: number | null;
  previousRank?: number | null;
  change?: number | null;
  region?: string | null;
  teamName: string;
  teamSlug: string;
  teamLogo: string | null;
  countryCode?: string | null;
};

function Change({ value }: { value?: number | null }) {
  if (!value) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[10px] text-muted">
        <Minus className="h-3 w-3" />
      </span>
    );
  }
  return value > 0 ? (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-400">
      <ArrowUp className="h-3 w-3" />
      {value}
    </span>
  ) : (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-400">
      <ArrowDown className="h-3 w-3" />
      {Math.abs(value)}
    </span>
  );
}

export function RankingTable({ rows, compact = false }: { rows: RankingRow[]; compact?: boolean }) {
  const gridCols = compact
    ? "grid-cols-[2.5rem_1fr_3.5rem_4.5rem] sm:grid-cols-[3rem_1fr_5rem_5rem_5rem]"
    : "grid-cols-[2.5rem_1fr_4.5rem_4rem] sm:grid-cols-[3rem_1fr_4.5rem_5rem_5rem_4.5rem_4.5rem]";

  return (
    <div className="card overflow-hidden">
      <div
        className={cn(
          "grid items-center gap-2 border-b border-line bg-surface/60 px-4 py-2.5 text-[9px] font-bold uppercase tracking-wider text-muted",
          gridCols,
        )}
      >
        <span>Rank</span>
        <span>Team</span>
        {!compact && <span className="hidden text-center sm:block">Country</span>}
        <span className="hidden text-center sm:block">Region</span>
        <span className="text-right">Points</span>
        {!compact && <span className="hidden text-right sm:block">Prev</span>}
        <span className="text-right">Change</span>
      </div>
      <div className="divide-y divide-line/50">
        {rows.map((row) => (
          <Link
            key={row.teamSlug}
            href={`/teams/${row.teamSlug}`}
            className={cn(
              "group grid items-center gap-2 px-4 py-3 transition-colors hover:bg-elevated/50",
              gridCols,
            )}
          >
            <span
              className={cn(
                "font-display text-lg font-bold tabular-nums",
                row.rank <= 3 ? "text-accent" : "text-muted",
              )}
            >
              {row.rank}
            </span>
            <div className="flex min-w-0 items-center gap-2.5">
              <EntityImage src={row.teamLogo} alt={row.teamName} size={compact ? 22 : 28} />
              <span className="truncate text-sm font-semibold transition-colors group-hover:text-accent">
                {row.teamName}
              </span>
            </div>
            {!compact && (
              <span className="hidden text-center text-[10px] font-semibold uppercase tracking-wider text-muted sm:block">
                {row.countryCode ?? "—"}
              </span>
            )}
            <span className="hidden text-center text-[10px] uppercase tracking-wider text-muted sm:block">
              {row.region ?? "—"}
            </span>
            <span className="text-right text-xs font-semibold tabular-nums text-ink/80">
              {row.points !== null ? row.points.toFixed(1) : "—"}
            </span>
            {!compact && (
              <span className="hidden text-right text-xs tabular-nums text-muted sm:block">
                {row.previousRank !== null && row.previousRank !== undefined ? `#${row.previousRank}` : "—"}
              </span>
            )}
            <span className="text-right">
              <Change value={row.change} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
