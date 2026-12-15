import Link from "next/link";
import { EntityImage, PlayerAvatar } from "@/components/ui/entity-image";
import { cn } from "@/lib/utils";

export function PlayerCard({
  player,
  className,
}: {
  player: {
    nickname: string;
    slug: string;
    fullName: string | null;
    avatarUrl: string | null;
    countryCode: string | null;
    teamName: string | null;
    teamSlug: string | null;
    teamLogo: string | null;
    teamRank?: number | null;
    role?: string | null;
  };
  className?: string;
}) {
  return (
    <Link
      href={`/players/${player.slug}`}
      className={cn("card card-hover group flex items-center gap-3 p-3.5", className)}
    >
      <PlayerAvatar src={player.avatarUrl} name={player.nickname} size={44} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold transition-colors group-hover:text-accent">{player.nickname}</p>
        <p className="truncate text-[11px] text-muted">{player.fullName ?? "Full name not listed"}</p>
        <div className="mt-1 flex items-center gap-1.5">
          {player.teamLogo && <EntityImage src={player.teamLogo} alt={player.teamName ?? "Team"} size={14} />}
          <span className="truncate text-[10px] uppercase tracking-wider text-ink/60">
            {player.teamName ?? "Free agent / unknown"}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        {player.countryCode && (
          <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-muted">
            {player.countryCode}
          </span>
        )}
        {player.role && (
          <span className="text-[9px] font-semibold uppercase tracking-wider text-accent">
            {player.role}
          </span>
        )}
      </div>
    </Link>
  );
}
