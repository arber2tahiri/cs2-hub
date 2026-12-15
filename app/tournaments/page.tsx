import Link from "next/link";
import { Filter, RotateCcw, Search, Trophy } from "lucide-react";
import { TournamentCard } from "@/components/tournaments/tournament-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { getTournamentYears, getTournaments } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const metadata = { title: "Tournaments" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "ongoing", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "completed", label: "Completed" },
];

export default async function TournamentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const status = first(params.status);
  const tier = first(params.tier);
  const year = first(params.year);
  const search = first(params.search);
  const page = Math.max(1, Number(first(params.page) || 1));

  const [result, years] = await Promise.all([
    getTournaments({
      status: status || undefined,
      tier: tier || undefined,
      year: year || undefined,
      search: search || undefined,
      page,
    }).catch(() => ({ items: [], total: 0, page: 1, pageCount: 1 })),
    getTournamentYears().catch(() => []),
  ]);

  const hasFilters = Boolean(status || tier || year || search);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Events"
        title="Tournaments"
        description="S-Tier and A-Tier Counter-Strike events with sourced dates, prize pools, locations and participating teams. Tiers are only shown when published."
        actions={
          <Link href="/calendar" className={buttonClasses("secondary", "md")}>
            Calendar view
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {STATUS_TABS.map((tab) => {
          const query = new URLSearchParams();
          if (tab.value) query.set("status", tab.value);
          if (tier) query.set("tier", tier);
          if (year) query.set("year", year);
          return (
            <Link
              key={tab.label}
              href={`/tournaments${query.size ? `?${query.toString()}` : ""}`}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                status === tab.value
                  ? "border-accent bg-accent text-[#0B0E13]"
                  : "border-line bg-surface/50 text-muted hover:border-accent/40 hover:text-ink",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      <form
        action="/tournaments"
        method="get"
        className="card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto_auto]"
      >
        {status && <input type="hidden" name="status" value={status} />}
        <label className="block">
          <span className="label mb-1.5 block">Search</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="search"
              defaultValue={search}
              placeholder="Event or organiser"
              className="h-10 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-accent/50"
            />
          </div>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Tier</span>
          <select
            name="tier"
            defaultValue={tier}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">All tiers</option>
            <option value="S">S-Tier</option>
            <option value="A">A-Tier</option>
          </select>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Year</span>
          <select
            name="year"
            defaultValue={year}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">All years</option>
            {years.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <button type="submit" className={buttonClasses("primary", "md", "h-10")}>
            <Filter className="h-4 w-4" /> Apply
          </button>
          {hasFilters && (
            <Link href="/tournaments" className={buttonClasses("ghost", "md", "h-10 px-2.5")} aria-label="Reset filters">
              <RotateCcw className="h-4 w-4" />
            </Link>
          )}
        </div>
      </form>

      <div className="mb-4 flex items-center justify-between text-xs text-muted">
        <p>
          <span className="font-semibold text-ink">{result.total}</span> tournament
          {result.total === 1 ? "" : "s"}
          {search && <> for â€œ{search}â€</>}
        </p>
        <p>
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {result.items.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((tournament) => (
              <TournamentCard key={tournament.id} tournament={tournament} />
            ))}
          </div>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/tournaments"
            params={{ status, tier, year, search }}
          />
        </>
      ) : (
        <EmptyState
          icon={<Trophy className="h-5 w-5" />}
          title="No tournaments found"
          description="Try another year, tier or search term. Events are imported from Liquipedia's S-Tier and A-Tier indexes."
          action={
            <Link href="/tournaments" className={buttonClasses("secondary", "sm")}>
              Reset filters
            </Link>
          }
        />
      )}
    </div>
  );
}

