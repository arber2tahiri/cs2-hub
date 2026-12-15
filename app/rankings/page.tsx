import Link from "next/link";
import { CalendarClock, Info, Medal, Search, TrendingUp, Trophy } from "lucide-react";
import { RankingTable } from "@/components/rankings/ranking-table";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage } from "@/components/ui/entity-image";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { getRankingDates, getRankings } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata = { title: "World Rankings" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const REGIONS = [
  { value: "", label: "World" },
  { value: "EU", label: "Europe" },
  { value: "AM", label: "Americas" },
  { value: "AS", label: "Asia" },
];

export default async function RankingsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const region = first(params.region);
  const date = first(params.date);
  const search = first(params.search);
  const sortParam = first(params.sort);
  const sort =
    sortParam === "points-desc" || sortParam === "change-desc" ? sortParam : undefined;
  const page = Math.max(1, Number(first(params.page) || 1));

  const [dates, result] = await Promise.all([
    getRankingDates().catch(() => []),
    getRankings({
      region: region || undefined,
      date: date || undefined,
      search: search || undefined,
      sort,
      page,
      pageSize: 50,
    }).catch(() => ({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
      date: null,
      source: null,
    })),
  ]);

  const podium = page === 1 && !search ? result.items.slice(0, 3) : [];

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Valve Regional Standings"
        title="World Rankings"
        description="The official Valve Regional Standings snapshot, ranked globally. Point totals, rank movement and region are exactly as published â€” never recalculated."
        actions={
          <Link href="/teams" className={buttonClasses("secondary", "md")}>
            <Trophy className="h-4 w-4" /> Team database
          </Link>
        }
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto]">
        <div className="flex flex-wrap items-center gap-1.5">
          {REGIONS.map((entry) => {
            const query = new URLSearchParams();
            if (entry.value) query.set("region", entry.value);
            if (result.date) query.set("date", result.date);
            return (
              <Link
                key={entry.label}
                href={`/rankings${query.size ? `?${query.toString()}` : ""}`}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  region === entry.value
                    ? "border-accent bg-accent text-[#0B0E13]"
                    : "border-line bg-surface/50 text-muted hover:border-accent/40 hover:text-ink",
                )}
              >
                {entry.label}
              </Link>
            );
          })}
        </div>

        <form action="/rankings" method="get" className="flex flex-wrap items-center gap-2">
          {region && <input type="hidden" name="region" value={region} />}
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="search"
              defaultValue={search}
              placeholder="Search team"
              className="h-9 w-44 rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-xs outline-none placeholder:text-muted/70 focus:border-accent/50"
            />
          </label>
          <select
            name="date"
            defaultValue={result.date ?? ""}
            className="h-9 rounded-lg border border-line bg-bg/60 px-2.5 text-xs outline-none focus:border-accent/50"
            aria-label="Ranking snapshot"
          >
            {dates.map((entry) => (
              <option key={entry} value={entry}>
                {formatDate(entry)}
              </option>
            ))}
          </select>
          <select
            name="sort"
            defaultValue={sort ?? ""}
            className="h-9 rounded-lg border border-line bg-bg/60 px-2.5 text-xs outline-none focus:border-accent/50"
            aria-label="Sort rankings"
          >
            <option value="">Rank (1 â†’ N)</option>
            <option value="points-desc">Points (High â†’ Low)</option>
            <option value="change-desc">Biggest climbers</option>
          </select>
          <button type="submit" className={buttonClasses("secondary", "sm", "h-9")}>
            Apply
          </button>
        </form>
      </div>

      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-lg border border-line/60 bg-surface/30 px-4 py-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 text-accent" />
          Snapshot: <span className="font-semibold text-ink/85">{result.date ? formatDate(result.date) : "â€”"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-accent" />
          Source: <span className="font-semibold text-ink/85">{result.source ?? "Valve Regional Standings"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-accent" />
          {result.total} ranked team{result.total === 1 ? "" : "s"} in view
        </span>
      </div>

      {podium.length === 3 && (
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {podium.map((row, index) => (
            <Link
              key={row.teamSlug}
              href={`/teams/${row.teamSlug}`}
              className={cn(
                "card card-hover relative overflow-hidden p-4",
                index === 0 && "border-accent/40",
              )}
            >
              <span
                className={cn(
                  "absolute right-3 top-3 font-display text-3xl font-extrabold tabular-nums",
                  index === 0 ? "text-accent/40" : "text-line",
                )}
              >
                #{row.rank}
              </span>
              <div className="flex items-center gap-3">
                <EntityImage src={row.teamLogo} alt={row.teamName} size={44} padded />
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold uppercase tracking-wide">{row.teamName}</p>
                  <p className="text-[10px] uppercase tracking-wider text-muted">
                    {row.region ?? "â€”"} Â· {row.points !== null ? row.points.toFixed(1) : "â€”"} pts
                  </p>
                </div>
              </div>
              <p className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                {index === 0 ? <Medal className="h-3.5 w-3.5 text-accent" /> : <Trophy className="h-3.5 w-3.5" />}
                {index === 0 ? "World #1" : `Top ${index + 1}`}
              </p>
            </Link>
          ))}
        </div>
      )}

      {result.items.length > 0 ? (
        <>
          <RankingTable rows={result.items} />
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/rankings"
            params={{ region, date: result.date ?? "", search, sort }}
          />
        </>
      ) : (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No ranking snapshot found"
          description="Run npm run data:fetch to import the latest Valve Regional Standings, then npm run db:seed."
          className="py-14"
        />
      )}

      <p className="mt-6 max-w-3xl text-[11px] leading-relaxed text-muted">
        Rankings are a point-in-time snapshot published by Valve and mirrored via Liquipedia. The region column
        reflects the regional sub-table a team appears in; ranks are global. Movement arrows compare against the
        previous published snapshot.
      </p>
    </div>
  );
}

