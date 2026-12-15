import Link from "next/link";
import { Filter, RotateCcw, Search, Users } from "lucide-react";
import { TeamCard } from "@/components/teams/team-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { getTeamRegions, getTeams } from "@/lib/queries";

export const metadata = { title: "Teams" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function TeamsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const search = first(params.search);
  const region = first(params.region);
  const page = Math.max(1, Number(first(params.page) || 1));

  const [result, regions] = await Promise.all([
    getTeams({ search: search || undefined, region: region || undefined, page }).catch(() => ({
      items: [],
      total: 0,
      page: 1,
      pageCount: 1,
    })),
    getTeamRegions().catch(() => []),
  ]);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Database"
        title="Teams"
        description="Professional Counter-Strike organisations, ordered by their latest Valve world ranking. Teams without a ranking are listed after ranked sides."
        actions={
          <Link href="/rankings" className={buttonClasses("secondary", "md")}>
            World rankings
          </Link>
        }
      />

      <form
        action="/teams"
        method="get"
        className="card mb-6 grid gap-3 p-4 sm:grid-cols-[1.6fr_1fr_auto_auto]"
      >
        <label className="block">
          <span className="label mb-1.5 block">Search</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="search"
              defaultValue={search}
              placeholder="Team name"
              className="h-10 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-accent/50"
            />
          </div>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Region</span>
          <select
            name="region"
            defaultValue={region}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none focus:border-accent/50"
          >
            <option value="">All regions</option>
            {regions.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button type="submit" className={buttonClasses("primary", "md", "h-10")}>
            <Filter className="h-4 w-4" /> Apply
          </button>
        </div>
        <div className="flex items-end">
          {(search || region) && (
            <Link href="/teams" className={buttonClasses("ghost", "md", "h-10 px-2.5")} aria-label="Reset filters">
              <RotateCcw className="h-4 w-4" />
            </Link>
          )}
        </div>
      </form>

      <div className="mb-4 flex items-center justify-between text-xs text-muted">
        <p>
          <span className="font-semibold text-ink">{result.total}</span> team
          {result.total === 1 ? "" : "s"}
          {search && <> matching â€œ{search}â€</>}
        </p>
        <p>
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {result.items.length > 0 ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((team) => (
              <TeamCard key={team.id} team={team} />
            ))}
          </div>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/teams"
            params={{ search, region }}
          />
        </>
      ) : (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No teams found"
          description="Try a different name or clear the region filter. The team database is populated from Liquipedia and Valve rankings."
          action={
            <Link href="/teams" className={buttonClasses("secondary", "sm")}>
              Reset filters
            </Link>
          }
        />
      )}
    </div>
  );
}

