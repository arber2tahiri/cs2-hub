import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { CountryCode, EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { formatNumber, formatPercent, formatRating, kdRatio } from "@/lib/format";
import { cn } from "@/lib/utils";

type PlayerCardData = {
  nickname: string;
  slug: string;
  fullName: string | null;
  avatarUrl: string | null;
  country?: string | null;
  countryCode: string | null;
  teamName: string | null;
  teamSlug: string | null;
  teamLogo: string | null;
  teamRank?: number | null;
  role?: string | null;
  maps?: number | null;
  kills?: number | null;
  deaths?: number | null;
  assists?: number | null;
  avgRating?: number | null;
  avgHs?: number | null;
};

export function PlayerCard({
  player,
  className,
}: {
  player: PlayerCardData;
  className?: string;
}) {
  const hasStats = Number(player.maps ?? 0) > 0;
  const metrics = [
    { label: "Rating", value: hasStats ? formatRating(player.avgRating) : "—" },
    { label: "K/D", value: hasStats ? kdRatio(player.kills, player.deaths) : "—" },
    { label: "HS%", value: hasStats ? formatPercent(player.avgHs) : "—" },
    { label: "Kills", value: hasStats ? formatNumber(player.kills) : "—" },
    { label: "Deaths", value: hasStats ? formatNumber(player.deaths) : "—" },
  ];

  return (
    <Link
      href={`/players/${player.slug}`}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-line/80 bg-card/90 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-accent/40 hover:bg-elevated/90 hover:shadow-[0_18px_44px_rgba(0,0,0,0.34)]",
        className,
      )}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/0 to-transparent transition-colors duration-300 group-hover:via-accent/60" aria-hidden />

      <div className="relative flex items-start gap-3.5 p-4 pb-3.5">
        <PlayerAvatar
          src={player.avatarUrl}
          name={player.nickname}
          size={64}
          className="ring-2 ring-line/80 transition-all duration-300 group-hover:ring-accent/45"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-bold uppercase leading-tight tracking-wide transition-colors group-hover:text-accent">
                {player.nickname}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted">
                {player.fullName ?? "Full name not listed"}
              </p>
            </div>
            <CountryCode code={player.countryCode} name={player.country} />
          </div>

          <div className="mt-2 flex min-w-0 items-center gap-1.5">
            {player.teamLogo ? (
              <EntityImage src={player.teamLogo} alt={player.teamName ?? "Team"} fallback={player.teamName ?? "Team"} size={16} padded />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-muted/60" aria-hidden />
            )}
            <span className="truncate text-[10px] font-semibold uppercase tracking-wider text-ink/70">
              {player.teamName ?? "Free agent"}
            </span>
            {player.teamRank !== null && player.teamRank !== undefined && (
              <span className="shrink-0 rounded bg-accent-muted px-1 text-[9px] font-bold text-accent">
                #{player.teamRank}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-auto grid grid-cols-5 border-t border-line/70 bg-bg/25">
        {metrics.map((metric) => (
          <div key={metric.label} className="border-r border-line/50 px-1.5 py-2.5 text-center last:border-r-0">
            <p className="text-[8px] font-bold uppercase tracking-wider text-muted">{metric.label}</p>
            <p className="mt-0.5 font-display text-sm font-bold tabular-nums text-ink/90">{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line/60 px-4 py-2">
        <span className="truncate text-[9px] font-bold uppercase tracking-wider text-accent/80">
          {player.role ?? "Role not listed"}
        </span>
        <span className={cn("shrink-0 text-[9px] text-muted", hasStats && "text-emerald-400/80")}>
          {hasStats ? "Verified stats" : "Stats unavailable"}
        </span>
      </div>
    </Link>
  );
}
