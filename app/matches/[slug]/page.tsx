import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  ArrowLeft,
  CalendarDays,
  Info,
  Map as MapIcon,
  Radio,
  Swords,
  Trophy,
  Tv,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorites/favorite-button";
import { LiveRefresher } from "@/components/matches/live-refresher";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage } from "@/components/ui/entity-image";
import { LocalTime } from "@/components/ui/local-time";
import { OfflineAwareScore, OfflineAwareStatusBadge } from "@/components/pwa/offline-live-guard";
import { getCurrentUser } from "@/lib/auth/session";
import { getFavoriteIds, getMatchBySlug } from "@/lib/queries";
import { formatDateTime, formatNumber, formatPercent, kdRatio } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const match = await getMatchBySlug(slug).catch(() => null);
  if (!match) notFound();
  const title = `${match.teamAName ?? "TBD"} vs ${match.teamBName ?? "TBD"}`;
  return {
    title,
    description: `${title} â€” ${match.tournamentName ?? "Counter-Strike 2"}${
      match.stage ? ` Â· ${match.stage}` : ""
    }. ${formatDateTime(match.startsAt)}.`,
  };
}

export default async function MatchDetailPage({ params }: Props) {
  const { slug } = await params;
  const match = await getMatchBySlug(slug);
  if (!match) notFound();

  const user = await getCurrentUser().catch(() => null);
  const favoriteIds = user ? await getFavoriteIds(user.id).catch(() => null) : null;

  const winnerA =
    match.scoreA !== null && match.scoreB !== null && match.scoreA > match.scoreB;
  const winnerB =
    match.scoreA !== null && match.scoreB !== null && match.scoreB > match.scoreA;
  const mapsByTeam = new Map<string, string>();
  if (match.teamAId && match.teamAName) mapsByTeam.set(match.teamAId, match.teamAName);
  if (match.teamBId && match.teamBName) mapsByTeam.set(match.teamBId, match.teamBName);

  return (
    <div className="container-page py-8">
      <Link
        href="/matches"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" /> All matches
      </Link>

      <LiveRefresher active={match.status === "live"} />

      <section className="card relative overflow-hidden">
        {match.status === "live" && <span className="absolute inset-x-0 top-0 h-0.5 bg-live" />}
        <div className="flex flex-col gap-4 border-b border-line/60 bg-surface/40 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <OfflineAwareStatusBadge status={match.status} />
              <Badge tone="muted">{match.format.toUpperCase()}</Badge>
              {match.tournamentTier && <Badge tone="accent">{match.tournamentTier}-Tier</Badge>}
            </div>
            {match.tournamentSlug ? (
              <Link
                href={`/tournaments/${match.tournamentSlug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink transition-colors hover:text-accent"
              >
                <Trophy className="h-4 w-4 text-accent" />
                {match.tournamentName}
              </Link>
            ) : (
              <p className="text-sm text-muted">Tournament not specified</p>
            )}
            <p className="mt-0.5 text-xs text-muted">
              {match.stage ?? "Stage TBD"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FavoriteButton
              type="match"
              id={match.id}
              initialFavorited={favoriteIds?.matches.has(match.id) ?? false}
              authenticated={Boolean(user)}
            />
            {match.streamUrl && (
              <a
                href={match.streamUrl}
                target="_blank"
                rel="noreferrer"
                className={buttonClasses("secondary", "md")}
              >
                <Tv className="h-4 w-4" /> Watch stream
              </a>
            )}
          </div>
        </div>

        <div className="grid items-center gap-6 p-6 sm:grid-cols-[1fr_auto_1fr] sm:p-10">
          <TeamBlock
            name={match.teamAName}
            slug={match.teamASlug}
            logo={match.teamALogo}
            rank={match.teamARank}
            country={match.teamACountry}
            score={match.scoreA}
            winner={winnerA}
          />
          <div className="flex flex-col items-center gap-2">
            <span className="font-display text-4xl font-extrabold tabular-nums text-ink/80 sm:text-5xl">
              {match.scoreA !== null && match.scoreB !== null ? (
                <>
                  <OfflineAwareScore status={match.status} score={match.scoreA} />
                  <span className="mx-2 text-line">:</span>
                  <OfflineAwareScore status={match.status} score={match.scoreB} />
                </>
              ) : (
                "VS"
              )}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">
              {match.status === "completed" ? "Final score" : match.status === "live" ? "Live" : "Scheduled"}
            </span>
          </div>
          <TeamBlock
            name={match.teamBName}
            slug={match.teamBSlug}
            logo={match.teamBLogo}
            rank={match.teamBRank}
            country={match.teamBCountry}
            score={match.scoreB}
            winner={winnerB}
            align="right"
          />
        </div>

        <div className="grid gap-4 border-t border-line/60 p-5 sm:grid-cols-3">
          <MetaItem
            icon={<CalendarDays className="h-4 w-4" />}
            label="Kick-off (local time)"
            value={<LocalTime value={match.startsAt} mode="datetime" />}
          />
          <MetaItem
            icon={<Radio className="h-4 w-4" />}
            label="Data source"
            value={match.provider === "pandascore" ? "PandaScore (live)" : "Liquipedia ticker"}
          />
          <MetaItem
            icon={<Info className="h-4 w-4" />}
            label="Last synced"
            value={
              match.lastSyncedAt ? <LocalTime value={match.lastSyncedAt} mode="datetime" /> : "Snapshot import"
            }
          />
        </div>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <MapIcon className="h-5 w-5 text-accent" /> Maps
          </h2>
          {match.maps.length > 0 ? (
            <div className="card divide-y divide-line/60 overflow-hidden">
              {match.maps.map((map) => (
                <div key={map.id} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 px-4 py-3">
                  <span className="font-display text-sm font-bold text-muted">M{map.mapNumber}</span>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{map.name}</p>
                      <StatusBadge status={map.status} />
                    </div>
                    <p className="text-[10px] uppercase tracking-wider text-muted">
                      {map.pickedByTeamId
                        ? `Picked by ${mapsByTeam.get(map.pickedByTeamId) ?? "team"}`
                        : map.isDecider
                          ? "Decider"
                          : "Veto order not supplied"}
                    </p>
                  </div>
                  <div className="text-right font-display text-lg font-bold tabular-nums">
                    {map.scoreA ?? "â€“"} <span className="text-line">:</span> {map.scoreB ?? "â€“"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<MapIcon className="h-5 w-5" />}
              title="Map details unavailable"
              description="The match ticker does not include the map veto or per-map scores. Connect PandaScore (PANDASCORE_API_TOKEN) to ingest map-level data and player statistics."
              className="py-10"
            />
          )}
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
            <Swords className="h-5 w-5 text-accent" /> Head-to-head
          </h2>
          <div className="card space-y-4 p-5">
            <TeamSide
              label="Team A"
              name={match.teamAName}
              slug={match.teamASlug}
              rank={match.teamARank}
              region={match.teamACountry}
            />
            <div className="h-px bg-line/60" />
            <TeamSide
              label="Team B"
              name={match.teamBName}
              slug={match.teamBSlug}
              rank={match.teamBRank}
              region={match.teamBCountry}
            />
            <p className="border-t border-line/60 pt-3 text-[10px] leading-relaxed text-muted">
              Historical head-to-head records are not part of the published snapshot. This panel only
              shows sourced team information, never estimated statistics.
            </p>
          </div>
        </section>
      </div>

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
          <Radio className="h-5 w-5 text-accent" /> Scoreboard
        </h2>
        {match.stats.length > 0 ? (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[48rem] text-sm">
              <thead>
                <tr className="border-b border-line bg-surface/60 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                  <th className="px-4 py-2.5">Player</th>
                  <th className="px-3 py-2.5">Team</th>
                  <th className="px-3 py-2.5 text-right">K</th>
                  <th className="px-3 py-2.5 text-right">D</th>
                  <th className="px-3 py-2.5 text-right">A</th>
                  <th className="px-3 py-2.5 text-right">K/D</th>
                  <th className="px-3 py-2.5 text-right">HS%</th>
                  <th className="px-3 py-2.5 text-right">ADR</th>
                  <th className="px-3 py-2.5 text-right">KAST</th>
                  <th className="px-4 py-2.5 text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/50">
                {match.stats.map((stat) => {
                  const computedHs =
                    stat.hsPercent ??
                    (stat.headshots !== null && stat.kills ? (stat.headshots / stat.kills) * 100 : null);
                  const teamLabel = stat.teamId ? (mapsByTeam.get(stat.teamId) ?? "â€”") : "â€”";
                  return (
                    <tr key={stat.id} className="hover:bg-elevated/40">
                      <td className="px-4 py-2.5">
                        <Link
                          href={`/players/${stat.playerSlug}`}
                          className="inline-flex items-center gap-2 font-semibold hover:text-accent"
                        >
                          <EntityImage src={stat.avatarUrl} alt={stat.nickname} size={22} rounded="full" />
                          {stat.nickname}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-muted">{teamLabel}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(stat.kills)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(stat.deaths)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(stat.assists)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {kdRatio(stat.kills, stat.deaths)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{formatPercent(computedHs)}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{stat.adr?.toFixed(1) ?? "â€”"}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {stat.kast !== null ? `${stat.kast.toFixed(1)}%` : "â€”"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-accent">
                        {stat.rating2?.toFixed(2) ?? "â€”"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon={<Radio className="h-5 w-5" />}
            title="Player statistics require a live data provider"
            description="Per-player K/D/A, HS%, ADR and rating are supplied by PandaScore. Without a token the platform shows no statistics rather than fabricated numbers."
            className="py-10"
            action={
              <Link href="/about" className={buttonClasses("secondary", "sm")}>
                How data works
              </Link>
            }
          />
        )}
      </section>

      <section className="mt-8">
        <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold uppercase tracking-wide">
          <Radio className="h-5 w-5 text-accent" /> Live match timeline
        </h2>
        <div className="card p-5 text-xs leading-relaxed text-muted">
          Round-by-round kill feeds and bomb-plant timeline events are only displayed when a provider
          WebSocket feed is enabled. The active REST adapter updates series and map scores via
          controlled polling without fabricating round events.
        </div>
      </section>

      {match.sourceUrl && (
        <p className="mt-6 text-[11px] text-muted">
          Source:{" "}
          <a href={match.sourceUrl} target="_blank" rel="noreferrer" className="underline decoration-line hover:text-accent">
            match page
          </a>{" "}
          Â· Data snapshot imported from Liquipedia (CC-BY-SA 3.0).
        </p>
      )}
    </div>
  );
}

function TeamBlock({
  name,
  slug,
  logo,
  rank,
  country,
  score,
  winner,
  align = "left",
}: {
  name: string | null;
  slug: string | null;
  logo: string | null;
  rank: number | null;
  country: string | null;
  score: number | null;
  winner: boolean;
  align?: "left" | "right";
}) {
  const body = (
    <div className={cn("flex flex-col items-center gap-3 text-center", align === "right" && "sm:items-center")}>
      <EntityImage src={logo} alt={name ?? "TBD"} fallback={name ?? "TBD"} size={80} padded />
      <div>
        <div className="flex items-center justify-center gap-2">
          {rank !== null && (
            <span className="rounded bg-accent-muted px-1.5 py-0.5 text-[10px] font-bold text-accent">#{rank}</span>
          )}
          <p className={cn("font-display text-2xl font-bold uppercase tracking-wide", !name && "italic text-muted")}>
            {name ?? "TBD"}
          </p>
        </div>
        <p className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">
          {country ?? "Country not listed"}
          {score !== null && winner ? " Â· Winner" : ""}
        </p>
      </div>
    </div>
  );
  if (slug) {
    return (
      <Link href={`/teams/${slug}`} className="group mx-auto max-w-[14rem]">
        <div className="transition-transform group-hover:-translate-y-0.5">{body}</div>
      </Link>
    );
  }
  return <div className="mx-auto max-w-[14rem]">{body}</div>;
}

function MetaItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-muted">{icon}</span>
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
        <p className="mt-0.5 text-xs font-medium text-ink/85">{value}</p>
      </div>
    </div>
  );
}

function TeamSide({
  label,
  name,
  slug,
  rank,
  region,
}: {
  label: string;
  name: string | null;
  slug: string | null;
  rank: number | null;
  region: string | null;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-[9px] font-bold uppercase tracking-wider text-muted">{label}</p>
        {slug ? (
          <Link href={`/teams/${slug}`} className="text-sm font-semibold hover:text-accent">
            {name}
          </Link>
        ) : (
          <p className="text-sm italic text-muted">{name ?? "TBD"}</p>
        )}
      </div>
      <div className="text-right">
        <p className="text-xs font-semibold text-accent">{rank !== null ? `#${rank}` : "Unranked"}</p>
        <p className="text-[10px] text-muted">{region ?? "â€”"}</p>
      </div>
    </div>
  );
}


