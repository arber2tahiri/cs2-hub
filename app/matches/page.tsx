import Link from "next/link";
import { CalendarDays, Filter, Radio, RotateCcw, Search, Swords } from "lucide-react";
import { MatchCard } from "@/components/matches/match-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { buttonClasses } from "@/components/ui/button";
import { getMatches, getTeamOptions, getTournamentOptions } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata = { title: "Matches" };

type SearchParams = Record<string, string | string[] | undefined>;

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Results" },
  { value: "canceled", label: "Canceled" },
];

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function MatchesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const status = first(params.status);
  const search = first(params.search);
  const tournament = first(params.tournament);
  const team = first(params.team);
  const from = first(params.from);
  const to = first(params.to);
  const sortParam = first(params.sort);
  const sort = sortParam === "date-asc" || sortParam === "date-desc" ? sortParam : undefined;
  const page = Math.max(1, Number(first(params.page) || 1));

  const [result, teamOptions, tournamentOptions] = await Promise.all([
    getMatches({
      status: status || undefined,
      search: search || undefined,
      tournament: tournament || undefined,
      team: team || undefined,
      from: from || undefined,
      to: to || undefined,
      sort,
      page,
    }).catch(() => ({ items: [], total: 0, page: 1, pageCount: 1 })),
    getTeamOptions().catch(() => []),
    getTournamentOptions().catch(() => []),
  ]);

  const baseParams: SearchParams = { status, search, tournament, team, from, to, sort };
  const hasFilters = Boolean(status || search || tournament || team || from || to || sort);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Competition"
        title="Matches"
        description="Every tracked fixture and result. Times are shown in your local timezone; filter by status, team, tournament or date range."
        actions={
          <>
            <Link href="/calendar" className={buttonClasses("secondary", "md")}>
              <CalendarDays className="h-4 w-4" /> Calendar
            </Link>
            <Link href="/rankings" className={buttonClasses("ghost", "md")}>
              Rankings
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {STATUS_TABS.map((tab) => {
          const active = status === tab.value;
          const query = new URLSearchParams();
          if (tab.value) query.set("status", tab.value);
          if (tournament) query.set("tournament", tournament);
          if (team) query.set("team", team);
          return (
            <Link
              key={tab.label}
              href={`/matches${query.size ? `?${query.toString()}` : ""}`}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "border-accent bg-accent text-[#0B0E13]"
                  : "border-line bg-surface/50 text-muted hover:border-accent/40 hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
        <span className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/50 px-2.5 py-1.5 text-[10px] text-muted">
          <Radio className="h-3 w-3 text-live" /> Live feed optional (PandaScore)
        </span>
      </div>

      <form
        action="/matches"
        method="get"
        className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {status && <input type="hidden" name="status" value={status} />}
        <label className="block">
          <span className="label mb-1.5 block">Search</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="search"
              defaultValue={search}
              placeholder="Team, event or stage"
              className="h-10 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-accent/50"
            />
          </div>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Tournament</span>
          <select
            name="tournament"
            defaultValue={tournament}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">All tournaments</option>
            {tournamentOptions.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Team</span>
          <select
            name="team"
            defaultValue={team}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">All teams</option>
            {teamOptions.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Sort</span>
          <select
            name="sort"
            defaultValue={sort ?? ""}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">Default order</option>
            <option value="date-asc">Soonest first</option>
            <option value="date-desc">Latest first</option>
          </select>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">From</span>
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          />
        </label>
        <label className="block">
          <span className="label mb-1.5 block">To</span>
          <input
            type="date"
            name="to"
            defaultValue={to}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          />
        </label>
        <div className="flex items-end gap-2 sm:col-span-2">
          <button type="submit" className={buttonClasses("primary", "md", "h-10")}>
            <Filter className="h-4 w-4" /> Apply filters
          </button>
          {hasFilters && (
            <Link href="/matches" className={buttonClasses("ghost", "md", "h-10 px-3")} aria-label="Reset filters">
              <RotateCcw className="h-4 w-4" /> Reset
            </Link>
          )}
        </div>
      </form>

      <div className="mb-4 flex items-center justify-between text-xs text-muted">
        <p>
          <span className="font-semibold text-ink">{result.total}</span> match{result.total === 1 ? "" : "es"} found
          {search && <> for â€œ{search}â€</>}
        </p>
        <p>
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {result.items.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/matches"
            params={baseParams}
          />
        </>
      ) : (
        <EmptyState
          icon={<Swords className="h-5 w-5" />}
          title="No matches match these filters"
          description="Try widening the date range or clearing the search. Live fixtures appear only when a provider token is configured or the ticker includes them."
          action={
            <Link href="/matches" className={buttonClasses("secondary", "sm")}>
              Reset filters
            </Link>
          }
        />
      )}
    </div>
  );
}

