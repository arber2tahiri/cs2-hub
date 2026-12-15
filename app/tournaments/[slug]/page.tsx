import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  Info,
  MapPin,
  Trophy,
  Users,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { MatchRow } from "@/components/matches/match-card";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage } from "@/components/ui/entity-image";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds, getTournamentBySlug } from "@/lib/queries";
import { formatDate, formatPrize } from "@/lib/format";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tournament = await getTournamentBySlug(slug).catch(() => null);
  if (!tournament) notFound();
  return {
    title: tournament.name,
    description: `${tournament.name} â€” ${tournament.tier ? `${tournament.tier}-Tier ` : ""}Counter-Strike tournament. ${
      tournament.startDate ? formatDate(tournament.startDate) : ""
    }${tournament.location ? ` Â· ${tournament.location}` : ""}.`,
  };
}

export default async function TournamentDetailPage({ params }: Props) {
  const { slug } = await params;
  const tournament = await getTournamentBySlug(slug);
  if (!tournament) notFound();

  const user = await getCurrentUser().catch(() => null);
  const favorites = user ? await getFavoriteIds(user.id).catch(() => null) : null;

  const upcoming = tournament.matches.filter((match) => match.status === "upcoming" || match.status === "live");
  const completed = tournament.matches.filter((match) => match.status === "completed");
  const stagesMap = new Map<string, typeof tournament.matches>();
  for (const match of [...upcoming, ...completed]) {
    const key = match.stage?.trim() || "Main stage";
    const list = stagesMap.get(key) ?? [];
    list.push(match);
    stagesMap.set(key, list);
  }
  const stages = Array.from(stagesMap.entries());

  return (
    <div className="container-page py-8">
      <Link
        href="/tournaments"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All tournaments
      </Link>

      <section className="card relative overflow-hidden">
        {tournament.bannerUrl && (
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
            style={{ backgroundImage: `url(${tournament.bannerUrl})` }}
            aria-hidden
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-accent-sheen opacity-60" aria-hidden />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:p-8">
          <EntityImage src={tournament.logoUrl} alt={tournament.name} size={92} padded className="bg-surface/60" />
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone={tournament.status === "ongoing" ? "live" : tournament.status === "upcoming" ? "accent" : "muted"}>
                {tournament.status === "ongoing" ? "Live now" : tournament.status}
              </Badge>
              {tournament.tier && <Badge tone="muted">{tournament.tier}-Tier</Badge>}
              {tournament.organizer && <Badge tone="info">{tournament.organizer}</Badge>}
            </div>
            <h1 className="font-display text-3xl font-bold uppercase leading-tight tracking-wide sm:text-4xl">
              {tournament.name}
            </h1>
            {tournament.description && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">{tournament.description}</p>
            )}

            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-xs sm:grid-cols-4">
              <div>
                <dt className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted">
                  <CalendarDays className="h-3 w-3" /> Dates
                </dt>
                <dd className="mt-0.5 font-medium">
                  {tournament.startDate ? formatDate(tournament.startDate) : "TBD"}
                  {tournament.endDate ? ` â€“ ${formatDate(tournament.endDate)}` : ""}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted">
                  <Trophy className="h-3 w-3" /> Prize pool
                </dt>
                <dd className="mt-0.5 font-medium">{formatPrize(tournament.prizePoolUsd)}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted">
                  <MapPin className="h-3 w-3" /> Location
                </dt>
                <dd className="mt-0.5 font-medium">{tournament.location ?? "Not disclosed"}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-muted">
                  <Users className="h-3 w-3" /> Teams
                </dt>
                <dd className="mt-0.5 font-medium">
                  {tournament.teamCount ?? (tournament.participants.length > 0 ? tournament.participants.length : "Not disclosed")}
                </dd>
              </div>
            </dl>
          </div>
          <div className="flex shrink-0 flex-row gap-2 sm:flex-col">
            <FavoriteButton
              type="tournament"
              id={tournament.id}
              initialFavorited={favorites?.tournaments.has(tournament.id) ?? false}
              authenticated={Boolean(user)}
            />
            {tournament.sourceUrl && (
              <a
                href={tournament.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses("secondary", "md")}
              >
                <ExternalLink className="h-4 w-4" /> Liquipedia
              </a>
            )}
          </div>
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold uppercase tracking-wide">
              Stages, Bracket &amp; Matches
            </h2>
            {stages.length > 1 && (
              <span className="text-[11px] text-muted">{stages.length} stages</span>
            )}
          </div>
          {tournament.matches.length > 0 ? (
            <div className="space-y-6">
              {stages.map(([stageName, stageMatches]) => (
                <div key={stageName} className="card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-line/60 bg-surface/60 px-4 py-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-accent">{stageName}</h3>
                    <span className="text-[10px] text-muted">
                      {stageMatches.length} match{stageMatches.length === 1 ? "" : "es"}
                    </span>
                  </div>
                  {stageMatches.map((match) => (
                    <MatchRow key={match.id} match={match} />
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Trophy className="h-5 w-5" />}
              title="No matches tracked yet"
              description="No fixtures or bracket matches for this event are present in the current snapshot. Match data is added as the ticker and live provider publish them."
              className="py-10"
            />
          )}

          {tournament.matches.length > 0 && (
            <p className="mt-3 text-[11px] text-muted">
              {upcoming.length} upcoming Â· {completed.length} completed in this snapshot.
            </p>
          )}
        </section>

        <aside className="space-y-6">
          <section>
            <h2 className="mb-3 font-display text-xl font-semibold uppercase tracking-wide">Participants</h2>
            {tournament.participants.length > 0 ? (
              <div className="card divide-y divide-line/50">
                {tournament.participants.map((team) => (
                  <Link
                    key={team.teamId}
                    href={`/teams/${team.slug}`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-elevated/50"
                  >
                    <EntityImage src={team.logoUrl} alt={team.name} size={26} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{team.name}</span>
                    {team.placement && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-accent">{team.placement}</span>
                    )}
                    {team.worldRank !== null && (
                      <span className="text-[10px] tabular-nums text-muted">#{team.worldRank}</span>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Users className="h-5 w-5" />}
                title="Participant list unavailable"
                description="The current snapshot does not include a confirmed participant list for this event."
                className="py-8"
              />
            )}
          </section>

          <section className="card p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Info className="h-4 w-4 text-accent" /> Event facts
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              <Fact label="Format" value={tournament.format ?? "Not disclosed"} />
              <Fact label="Country" value={tournament.country ?? "Not disclosed"} />
              <Fact label="Currency" value={tournament.currency ?? "USD"} />
              <Fact label="Source" value={tournament.sourceName} />
              <Fact
                label="Last synced"
                value={tournament.lastSyncedAt ? formatDate(tournament.lastSyncedAt) : "Snapshot import"}
              />
            </dl>
          </section>
        </aside>
      </div>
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


