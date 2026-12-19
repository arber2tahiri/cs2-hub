"use client";

import {
  CalendarDays,
  Newspaper,
  Swords,
  Trophy,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PlayerAvatar, EntityImage } from "@/components/ui/entity-image";
import {
  SEARCH_GROUP_ORDER,
  buildSearchHits,
  type SearchHit,
  type SearchHitKind,
  type SearchResults,
} from "@/lib/search-client";
import { cn } from "@/lib/utils";

const GROUP_ICONS: Record<SearchHitKind, LucideIcon> = {
  player: UserRound,
  team: Users,
  tournament: Trophy,
  match: Swords,
  news: Newspaper,
};

export function SearchSuggestions({
  results,
  activeIndex = -1,
  onActiveChange,
  onSelect,
  dense = false,
}: {
  results: SearchResults;
  activeIndex?: number;
  onActiveChange?: (index: number) => void;
  onSelect: (hit: SearchHit) => void;
  dense?: boolean;
}) {
  const hits = buildSearchHits(results);

  return (
    <div className={cn("space-y-1", dense ? "p-2" : "p-2.5")} role="listbox" aria-label="Search suggestions">
      {SEARCH_GROUP_ORDER.map(({ kind, label }) => {
        const groupHits = hits.filter((hit) => hit.kind === kind);
        if (groupHits.length === 0) return null;
        const Icon = GROUP_ICONS[kind];

        return (
          <div key={kind} className="mb-1 last:mb-0">
            <p className="flex items-center gap-1.5 px-3 pb-1.5 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
              <Icon className="h-3.5 w-3.5 text-accent" />
              {label}
            </p>
            <div className="space-y-0.5">
              {groupHits.map((hit) => {
                const index = hits.indexOf(hit);
                return (
                  <button
                    key={hit.id}
                    type="button"
                    role="option"
                    aria-selected={index === activeIndex}
                    onMouseEnter={() => onActiveChange?.(index)}
                    onClick={() => onSelect(hit)}
                    className={cn(
                      "group/row flex w-full items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 text-left transition-all duration-150",
                      index === activeIndex
                        ? "border-accent/30 bg-accent-muted text-ink"
                        : "text-ink/85 hover:bg-elevated hover:text-ink",
                    )}
                  >
                    <SuggestionImage hit={hit} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold leading-tight">{hit.title}</span>
                      {hit.subtitle && (
                        <span className="mt-0.5 block truncate text-[11px] text-muted">{hit.subtitle}</span>
                      )}
                    </span>
                    {hit.meta && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted group-hover/row:text-accent">
                        {hit.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SuggestionImage({ hit }: { hit: SearchHit }) {
  if (hit.imageType === "avatar") {
    return <PlayerAvatar src={hit.imageSrc} name={hit.imageAlt} size={30} />;
  }

  if (hit.imageType === "logo") {
    return (
      <EntityImage
        src={hit.imageSrc}
        alt={hit.imageAlt}
        fallback={hit.imageAlt}
        size={30}
        padded
        rounded="md"
      />
    );
  }

  const Icon = hit.kind === "news" ? Newspaper : hit.kind === "match" ? CalendarDays : UserRound;
  return (
    <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md border border-line bg-elevated text-muted">
      <Icon className="h-4 w-4" />
    </span>
  );
}
