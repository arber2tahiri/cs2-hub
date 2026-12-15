import Link from "next/link";
import { EntityImage } from "@/components/ui/entity-image";
import { cn } from "@/lib/utils";

export function TeamCard({
  team,
  className,
}: {
  team: {
    name: string;
    slug: string;
    logoUrl: string | null;
    worldRank: number | null;
    countryCode?: string | null;
    region?: string | null;
    coach?: string | null;
  };
  className?: string;
}) {
  return (
    <Link
      href={`/teams/${team.slug}`}
      className={cn("card card-hover group flex items-center gap-3 p-3.5", className)}
    >
      <div className="relative">
        <EntityImage src={team.logoUrl} alt={team.name} size={40} padded />
        {team.worldRank !== null && (
          <span className="absolute -left-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded bg-accent px-1 text-[10px] font-bold tabular-nums text-[#0B0E13]">
            {team.worldRank}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold transition-colors group-hover:text-accent">{team.name}</p>
        <p className="truncate text-[11px] text-muted">
          {[team.region, team.countryCode].filter(Boolean).join(" · ") || "Region not listed"}
        </p>
      </div>
      {team.coach && (
        <div className="hidden text-right sm:block">
          <p className="text-[9px] uppercase tracking-wider text-muted">Coach</p>
          <p className="truncate text-[11px] text-ink/70">{team.coach}</p>
        </div>
      )}
    </Link>
  );
}
