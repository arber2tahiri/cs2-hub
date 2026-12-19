import Link from "next/link";
import { Filter, RotateCcw, Search, ShieldCheck, UserRound } from "lucide-react";
import { PlayerCard } from "@/components/players/player-card";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Pagination } from "@/components/ui/pagination";
import { ATTRIBUTION } from "@/lib/constants";
import { getPlayers } from "@/lib/queries";

export const metadata = { title: "Players" };

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

const ROLES = [
  { value: "", label: "All roles" },
  { value: "awp", label: "AWPer" },
  { value: "rifle", label: "Rifler" },
  { value: "igl", label: "In-game leader" },
  { value: "entry", label: "Entry fragger" },
  { value: "support", label: "Support" },
  { value: "lurk", label: "Lurker" },
  { value: "coach", label: "Coach" },
];

export default async function PlayersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const search = first(params.search);
  const role = first(params.role);
  const country = first(params.country);
  const page = Math.max(1, Number(first(params.page) || 1));

  const result = await getPlayers({
    search: search || undefined,
    role: role || undefined,
    country: country || undefined,
    page,
    pageSize: 30,
  }).catch(() => ({ items: [], total: 0, page: 1, pageCount: 1 }));

  const hasFilters = Boolean(search || role || country);

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Player database"
        title="Players"
        description="Profiles, nationalities, current organisations and verified performance data. Search by nickname, real name or team."
        actions={
          <Link href="/teams" className={buttonClasses("secondary", "md")}>
            Browse teams
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted">
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/60 px-2.5 py-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-accent" /> Sourced from {ATTRIBUTION.liquipedia.name}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface/60 px-2.5 py-1.5">
          Rating, K/D and HS% only when a stats provider supplies them
        </span>
      </div>

      <form
        action="/players"
        method="get"
        className="panel mb-6 grid gap-3 p-4 sm:grid-cols-[1.6fr_1fr_0.7fr_auto_auto]"
      >
        <label className="block">
          <span className="label mb-1.5 block">Search</span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent/70" />
            <input
              name="search"
              defaultValue={search}
              placeholder="Nickname, full name or team"
              className="h-10 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none transition-colors placeholder:text-muted/70 focus:border-accent/50"
            />
          </div>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Role</span>
          <select
            name="role"
            defaultValue={role}
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm outline-none transition-colors focus:border-accent/50"
          >
            {ROLES.map((entry) => (
              <option key={entry.value} value={entry.value}>
                {entry.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label mb-1.5 block">Country</span>
          <input
            name="country"
            defaultValue={country}
            maxLength={2}
            placeholder="e.g. SE"
            className="h-10 w-full rounded-lg border border-line bg-bg/60 px-3 text-sm uppercase outline-none transition-colors placeholder:normal-case placeholder:text-muted/70 focus:border-accent/50"
          />
        </label>
        <div className="flex items-end">
          <button type="submit" className={buttonClasses("primary", "md", "h-10")}>
            <Filter className="h-4 w-4" /> Apply
          </button>
        </div>
        <div className="flex items-end">
          {hasFilters ? (
            <Link href="/players" className={buttonClasses("ghost", "md", "h-10 px-2.5")} aria-label="Reset filters" title="Reset filters">
              <RotateCcw className="h-4 w-4" />
            </Link>
          ) : (
            <span className="hidden h-10 w-10 sm:block" aria-hidden />
          )}
        </div>
      </form>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3 text-xs text-muted">
        <p>
          <span className="font-bold text-ink">{result.total}</span> player{result.total === 1 ? "" : "s"}
          {search && <> matching &quot;{search}&quot;</>}
        </p>
        <p className="tabular-nums">
          Page {result.page} of {result.pageCount}
        </p>
      </div>

      {result.items.length > 0 ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {result.items.map((player) => (
              <PlayerCard key={player.id} player={player} />
            ))}
          </div>
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            basePath="/players"
            params={{ search, role, country }}
          />
        </>
      ) : (
        <EmptyState
          icon={<UserRound className="h-5 w-5" />}
          title="No players found"
          description="Try a shorter nickname, a real name, a team tag, or clear the role and country filters."
          action={
            <Link href="/players" className={buttonClasses("secondary", "sm")}>
              Reset filters
            </Link>
          }
        />
      )}
    </div>
  );
}
