import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EntityImage } from "@/components/ui/entity-image";
import { LocalTime } from "@/components/ui/local-time";
import { OfflineAwareScore, OfflineAwareStatusBadge } from "@/components/pwa/offline-live-guard";
import { cn } from "@/lib/utils";
import type { MatchListItem } from "@/lib/queries";

function TeamLine({
  name,
  slug,
  logo,
  rank,
  score,
  winner,
  live,
  status,
  align = "left",
}: {
  name: string | null;
  slug: string | null;
  logo: string | null;
  rank: number | null;
  score: number | null;
  winner: boolean;
  live: boolean;
  status: string;
  align?: "left" | "right";
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3",
        align === "right" && "flex-row-reverse text-right",
      )}
    >
      <EntityImage src={logo} alt={name ?? "TBD"} fallback={name ?? "TBD"} size={30} />
      <div className={cn("min-w-0 flex-1", align === "right" && "flex flex-col items-end")}>
        <div className="flex items-center gap-2">
          {rank !== null && (
            <span className="text-[10px] font-bold tabular-nums text-muted">#{rank}</span>
          )}
          <span
            className={cn(
              "truncate text-sm font-semibold",
              winner ? "text-ink" : "text-ink/80",
              !name && "italic text-muted",
            )}
          >
            {name ?? "TBD"}
          </span>
        </div>
        {slug && (
          <span className="hidden text-[10px] uppercase tracking-wider text-muted sm:block">
            {live ? "playing" : ""}
          </span>
        )}
      </div>
      <div
        className={cn(
          "flex h-8 min-w-8 items-center justify-center rounded-md border px-1.5 text-sm font-bold tabular-nums",
          score !== null
            ? winner
              ? "border-accent/40 bg-accent-muted text-accent"
              : "border-line bg-surface text-ink/70"
            : "border-line/60 bg-transparent text-muted",
        )}
      >
        {status === "live" ? <OfflineAwareScore status={status} score={score} /> : (score ?? "–")}
      </div>
    </div>
  );
}

export function MatchCard({ match, className }: { match: MatchListItem; className?: string }) {
  const isLive = match.status === "live";
  const isCompleted = match.status === "completed";
  const winnerA =
    isCompleted && match.scoreA !== null && match.scoreB !== null && match.scoreA > match.scoreB;
  const winnerB =
    isCompleted && match.scoreA !== null && match.scoreB !== null && match.scoreB > match.scoreA;

  return (
    <Link
      href={`/matches/${match.slug}`}
      className={cn(
        "card card-hover group relative block overflow-hidden p-4 transition-transform",
        isLive && "border-live/40",
        className,
      )}
    >
      {isLive && <span className="absolute inset-x-0 top-0 h-0.5 bg-live" />}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <OfflineAwareStatusBadge status={match.status} />
          <span className="truncate text-[11px] font-medium text-muted">
            <LocalTime value={match.startsAt} mode="matchday" />
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {match.tournamentTier && (
            <span className="rounded border border-line px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted">
              {match.tournamentTier}-Tier
            </span>
          )}
          <span className="rounded border border-line px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted">
            {match.format}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <TeamLine
          name={match.teamAName}
          slug={match.teamASlug}
          logo={match.teamALogo}
          rank={match.teamARank}
          score={match.scoreA}
          winner={winnerA}
          live={isLive}
          status={match.status}
        />
        <TeamLine
          name={match.teamBName}
          slug={match.teamBSlug}
          logo={match.teamBLogo}
          rank={match.teamBRank}
          score={match.scoreB}
          winner={winnerB}
          live={isLive}
          status={match.status}
        />
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line/60 pt-3">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium text-ink/70">
            {match.tournamentName ?? "Tournament not specified"}
          </p>
          {match.stage && <p className="truncate text-[10px] text-muted">{match.stage}</p>}
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition-colors group-hover:text-accent" />
      </div>
    </Link>
  );
}

export function MatchRow({ match }: { match: MatchListItem }) {
  const isLive = match.status === "live";
  const isCompleted = match.status === "completed";
  const winnerA =
    isCompleted && match.scoreA !== null && match.scoreB !== null && match.scoreA > match.scoreB;
  const winnerB =
    isCompleted && match.scoreA !== null && match.scoreB !== null && match.scoreB > match.scoreA;

  return (
    <Link
      href={`/matches/${match.slug}`}
      className="group grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line/50 px-4 py-3 transition-colors last:border-0 hover:bg-elevated/50 sm:grid-cols-[7rem_1fr_auto]"
    >
      <div className="hidden items-center gap-2 sm:flex">
        <OfflineAwareStatusBadge status={match.status} />
        <span className="text-[10px] text-muted">
          <LocalTime value={match.startsAt} mode="date" />
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            {[
              { name: match.teamAName, logo: match.teamALogo, score: match.scoreA, win: winnerA },
              { name: match.teamBName, logo: match.teamBLogo, score: match.scoreB, win: winnerB },
            ].map((team, index) => (
              <div key={index} className="flex items-center gap-2">
                <EntityImage src={team.logo} alt={team.name ?? "TBD"} size={20} />
                <span
                  className={cn(
                    "truncate text-xs font-medium",
                    team.win ? "text-ink" : "text-ink/70",
                    !team.name && "italic text-muted",
                  )}
                >
                  {team.name ?? "TBD"}
                </span>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-end gap-1.5 text-xs font-bold tabular-nums">
            <span className={winnerA ? "text-accent" : "text-ink/60"}>
              {isLive ? <OfflineAwareScore status={match.status} score={match.scoreA} /> : (match.scoreA ?? "–")}
            </span>
            <span className={winnerB ? "text-accent" : "text-ink/60"}>
              {isLive ? <OfflineAwareScore status={match.status} score={match.scoreB} /> : (match.scoreB ?? "–")}
            </span>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-1.5 text-[10px] text-muted sm:hidden">
          {isLive && <Badge tone="live" dot>Live</Badge>}
          <span className="truncate">{match.tournamentName ?? "—"}</span>
        </div>
      </div>
      <div className="hidden max-w-[14rem] text-right sm:block">
        <p className="truncate text-[11px] text-ink/70">{match.tournamentName ?? "—"}</p>
        <p className="truncate text-[10px] text-muted">{match.stage ?? match.format}</p>
      </div>
    </Link>
  );
}

export function MatchTime({ value }: { value: Date | string }) {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-muted">
      <Clock className="h-3 w-3" />
      <LocalTime value={value} mode="matchday" />
    </span>
  );
}
