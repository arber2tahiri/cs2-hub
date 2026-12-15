import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  ArrowLeft,
  ExternalLink,
  Globe2,
  MapPin,
  Shield,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { MatchRow } from "@/components/matches/match-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds, getTeamBySlug } from "@/lib/queries";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const team = await getTeamBySlug(slug).catch(() => null);
  if (!team) notFound();
  return {
    title: team.name,
    description: `${team.name}${team.worldRank ? ` â€” world #${team.worldRank}` : ""}. Roster, recent matches, tournament results and ranking history.`,
  };
}

export default async function TeamDetailPage({ params }: Props) {
  const { slug } = await params;
  const team = await getTeamBySlug(slug);
  if (!team) notFound();

  const user = await getCurrentUser().catch(() => null);
  const favorites = user ? await getFavoriteIds(user.id).catch(() => null) : null;

  const upcoming = team.matches.filter((match) => match.status === "upcoming" || match.status === "live");
  const results = team.matches.filter((match) => match.status === "completed");
  const wins = results.filter((match) => {
    if (match.scoreA === null || match.scoreB === null) return false;
    const isA = match.teamASlug === team.slug;
    return isA ? match.scoreA > match.scoreB : match.scoreB > match.scoreA;
  }).length;

  return (
    <div className="container-page py-8">
      <Link
        href="/teams"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All teams
      </Link>

      <section className="card relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-accent-sheen opacity-60" aria-hidden />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:p-8">
          <EntityImage src={team.logoUrl} alt={team.name} size={96} padded className="bg-surface/60" />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {team.worldRank !== null && <Badge tone="accent">World #{team.worldRank}</Badge>}
              {team.region && <Badge tone="muted">{team.region}</Badge>}
              {team.tag && <Badge tone="info">{team.tag}</Badge>}
            </div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-3xl font-bold uppercase tracking-wide sm:text-4xl">{team.name}</h1>
              <span className="text-sm font-semibold text-muted">{team.countryCode ?? ""}</span>
            </div>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              {team.country && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" /> {team.country}
                </span>
              )}
              {team.coach && (
                <span className="inline-flex items-center gap-1">
                  <Shield className="h-3 w-3" /> Coach: {team.coach}
                </span>
              )}
              {team.foundedYear && (
                <span className="inline-flex items-center gap-1">
                  <Trophy className="h-3 w-3" /> Founded {team.foundedYear}
                </span>
              )}
            </p>
            {team.description && <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{team.description}</p>}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            <FavoriteButton
              type="team"
              id={team.id}
              initialFavorited={favorites?.teams.has(team.id) ?? false}
              authenticated={Boolean(user)}
            />
            {team.website && (
              <a href={team.website} target="_blank" rel="noreferrer" className={buttonClasses("secondary", "md")}>
                <Globe2 className="h-4 w-4" /> Website
              </a>
            )}
            {team.sourceUrl && (
              <a href={team.sourceUrl} target="_blank" rel="noreferrer" className={buttonClasses("ghost", "md")}>
                <ExternalLink className="h-4 w-4" /> Source
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-line/60 bg-line/50 sm:grid-cols-4">
          <Stat label="World rank" value={team.worldRank !== null ? `#${team.worldRank}` : "Unranked"} highlight />
          <Stat label="Ranking points" value={team.rankingPoints !== null ? team.rankingPoints.toFixed(1) : "â€”"} />
          <Stat label="Active roster" value={String(team.roster.length)} />
          <Stat
            label="Recent record"
            value={results.length > 0 ? `${wins}W â€“ ${results.length - wins}L` : "No results"}
          />
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
              <Users className="h-5 w-5 text-accent" /> Roster
            </h2>
            <span className="text-[10px] uppercase tracking-wider text-muted">
              Current Â· {team.ranking?.rankingDate ? `ranking ${formatDate(team.ranking.rankingDate)}` : "unranked"}
            </span>
          </div>
          {team.roster.length > 0 ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {team.roster.map((player) => (
                <Link
                  key={player.playerId}
                  href={`/players/${player.slug}`}
                  className="card card-hover flex items-center gap-3 p-3"
                >
                  <PlayerAvatar src={player.avatarUrl} name={player.nickname} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{player.nickname}</p>
                    <p className="truncate text-[11px] text-muted">{player.fullName ?? "Full name not listed"}</p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-wider text-ink/50">
                      {player.role ?? "Player"} Â· {player.countryCode ?? "â€”"}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<UserRound className="h-5 w-5" />}
              title="Roster not published"
              description="The current snapshot does not include an active roster for this team."
              className="py-10"
            />
          )}

          <h2 className="mb-3 mt-8 font-display text-xl font-semibold uppercase tracking-wide">
            Upcoming &amp; live matches
          </h2>
          {upcoming.length > 0 ? (
            <div className="card overflow-hidden">
              {upcoming.map((match) => (
                <MatchRow key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No upcoming matches scheduled"
              description="Upcoming and live fixtures for this team will appear here when published."
              className="py-8"
            />
          )}

          <h2 className="mb-3 mt-8 font-display text-xl font-semibold uppercase tracking-wide">
            Recent results
          </h2>
          {results.length > 0 ? (
            <div className="card overflow-hidden">
              {results.map((match) => (
                <MatchRow key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No completed results recorded"
              description="Historical match results for this team will appear here as they finish."
              className="py-8"
            />
          )}
        </section>

        <aside className="space-y-6">
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
              <Trophy className="h-5 w-5 text-accent" /> Events
            </h2>
            {team.tournaments.length > 0 ? (
              <div className="card divide-y divide-line/50">
                {team.tournaments.map((tournament) => (
                  <Link
                    key={tournament.id}
                    href={`/tournaments/${tournament.slug}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-elevated/50"
                  >
                    <EntityImage src={tournament.logoUrl} alt={tournament.name} size={28} padded />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">{tournament.name}</p>
                      <p className="text-[10px] text-muted">
                        {tournament.startDate ? formatDate(tournament.startDate) : "TBD"}
                        {tournament.placement ? ` Â· ${tournament.placement}` : ""}
                      </p>
                    </div>
                    {tournament.tier && <Badge tone="muted">{tournament.tier}</Badge>}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="card p-4 text-xs text-muted">
                No event participation is recorded in the current snapshot. Participant data is imported when
                Liquipedia publishes it.
              </div>
            )}
          </section>

          <section className="card p-5">
            <h3 className="text-sm font-semibold">Team facts</h3>
            <dl className="mt-3 space-y-2 text-xs">
              <Fact label="Region" value={team.region ?? "Not listed"} />
              <Fact label="Country" value={team.country ?? "Not listed"} />
              <Fact label="Roster size" value={String(team.roster.length)} />
              <Fact
                label="Rank updated"
                value={team.rankUpdatedAt ? formatDate(team.rankUpdatedAt) : "Snapshot import"}
              />
              <Fact label="Source" value={team.sourceName} />
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="bg-card px-4 py-3">
      <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
      <p className={cn("mt-0.5 font-display text-lg font-bold tabular-nums", highlight && "text-accent")}>{value}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <dt className="shrink-0 text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink/85">{value}</dd>
    </div>
  );
}


