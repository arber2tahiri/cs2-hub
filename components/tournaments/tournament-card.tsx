import Link from "next/link";
import { CalendarDays, MapPin, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EntityImage } from "@/components/ui/entity-image";
import { formatDate, formatPrize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Tournament } from "@/lib/db/schema";

const statusTone = { ongoing: "live", upcoming: "accent", completed: "muted" } as const;

export function TournamentCard({ tournament, className }: { tournament: Tournament; className?: string }) {
  return (
    <Link
      href={`/tournaments/${tournament.slug}`}
      className={cn("card card-hover group flex flex-col overflow-hidden", className)}
    >
      <div className="relative flex items-start gap-3 border-b border-line/60 bg-surface/50 p-4">
        <EntityImage src={tournament.logoUrl} alt={tournament.name} size={44} padded />
        <div className="min-w-0 flex-1">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <Badge tone={statusTone[tournament.status as keyof typeof statusTone] ?? "muted"}>
              {tournament.status === "ongoing" ? "Live" : tournament.status}
            </Badge>
            {tournament.tier && <Badge tone="muted">{tournament.tier}-Tier</Badge>}
          </div>
          <h3 className="font-display text-lg font-semibold uppercase leading-tight tracking-wide transition-colors group-hover:text-accent">
            {tournament.name}
          </h3>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2 p-4 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-3.5 w-3.5 text-muted" />
          {tournament.startDate ? formatDate(tournament.startDate) : "TBD"}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Trophy className="h-3.5 w-3.5 text-accent/80" />
          {formatPrize(tournament.prizePoolUsd)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5" />
          <span className="truncate">{tournament.location ?? "Location TBD"}</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" />
          {tournament.teamCount ? `${tournament.teamCount} teams` : "Field TBD"}
        </span>
      </div>
    </Link>
  );
}
