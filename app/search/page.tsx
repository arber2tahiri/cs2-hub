import Link from "next/link";
import { Newspaper, Search as SearchIcon, Trophy } from "lucide-react";
import { MatchRow } from "@/components/matches/match-card";
import { PlayerCard } from "@/components/players/player-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { SectionHeader } from "@/components/ui/section-header";
import { TeamCard } from "@/components/teams/team-card";
import { FULL_SEARCH_LIMIT } from "@/lib/search-client";
import { globalSearch } from "@/lib/queries";

export const metadata = { title: "Search" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.q) ? params.q[0] : params.q;
  const query = (raw ?? "").trim().slice(0, 60);
  const results = query.length >= 2 ? await globalSearch(query, FULL_SEARCH_LIMIT).catch(() => null) : null;

  const total = results
    ? results.teams.length + results.players.length + results.tournaments.length + results.matches.length + results.news.length
    : 0;

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Discover"
        title="Search"
        description="Find teams, players, tournaments, matches and headlines. Use Ctrl K from anywhere to open quick search."
      />

      <form action="/search" method="get" className="card mb-8 flex gap-2 p-3">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            name="q"
            defaultValue={query}
            autoFocus
            placeholder="Try â€œMOUZâ€, â€œmajorâ€, â€œZywOoâ€ or an event name"
            className="h-11 w-full rounded-lg border border-line bg-bg/60 pl-9 pr-3 text-sm outline-none placeholder:text-muted/70 focus:border-accent/50"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-lg bg-accent px-5 text-sm font-bold text-[#0B0E13] transition-colors hover:bg-accent-hover"
        >
          Search
        </button>
      </form>

      {query.length < 2 && (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title="Start typing to search"
          description="Enter at least two characters. Search covers the team, player, tournament, match and news databases."
        />
      )}

      {query.length >= 2 && results && total === 0 && (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title={`No results for â€œ${query}â€`}
          description="Check the spelling or try a team tag, player nickname or event name."
        />
      )}

      {results && total > 0 && (
        <div className="space-y-10">
          <p className="text-xs text-muted">
            <span className="font-semibold text-ink">{total}</span> result{total === 1 ? "" : "s"} for â€œ
            {query}â€
          </p>

          {results.teams.length > 0 && (
            <section>
              <SectionHeader title="Teams" subtitle={`${results.teams.length} match${results.teams.length === 1 ? "" : "es"}`} />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.teams.map((team) => (
                  <TeamCard key={team.slug} team={team} />
                ))}
              </div>
            </section>
          )}

          {results.players.length > 0 && (
            <section>
              <SectionHeader title="Players" subtitle="Nickname or full name matches" />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {results.players.map((player) => (
                  <PlayerCard key={player.slug} player={player} />
                ))}
              </div>
            </section>
          )}

          {results.tournaments.length > 0 && (
            <section>
              <SectionHeader title="Tournaments" subtitle="Events and qualifiers" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.tournaments.map((tournament) => (
                  <Link
                    key={tournament.slug}
                    href={`/tournaments/${tournament.slug}`}
                    className="card card-hover flex items-center gap-3 p-4"
                  >
                    <Trophy className="h-8 w-8 shrink-0 text-accent/70" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{tournament.name}</p>
                      <p className="text-[10px] uppercase tracking-wider text-muted">{tournament.status}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {results.matches.length > 0 && (
            <section>
              <SectionHeader title="Matches" subtitle="Fixtures and results" />
              <div className="card overflow-hidden">
                {results.matches.map((match) => (
                  <MatchRow key={match.slug} match={match} />
                ))}
              </div>
            </section>
          )}

          {results.news.length > 0 && (
            <section>
              <SectionHeader title="Headlines" subtitle="From the news feed" />
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {results.news.map((article) => (
                  <Link
                    key={article.slug}
                    href={`/news/${article.slug}`}
                    className="card card-hover flex items-start gap-3 p-4"
                  >
                    <Newspaper className="mt-0.5 h-5 w-5 shrink-0 text-accent/80" />
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-medium">{article.title}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wider text-muted">{article.source}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {!results && query.length >= 2 && (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title="Search unavailable"
          description="The search service could not reach the database. Try again in a moment."
        />
      )}
    </div>
  );
}

