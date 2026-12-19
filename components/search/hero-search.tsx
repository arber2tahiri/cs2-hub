"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Loader2, Search, X } from "lucide-react";
import { SearchSuggestions } from "./search-suggestions";
import { useSearchResults } from "./use-search-results";
import { buildSearchHits, searchHref, type SearchHit } from "@/lib/search-client";
import { cn } from "@/lib/utils";

/** Inline premium search with live suggestions and full keyboard navigation. */
export function HeroSearch({ className }: { className?: string }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { results, loading, error } = useSearchResults(query);
  const hits = useMemo(() => buildSearchHits(results), [results]);
  const trimmed = query.trim();

  useEffect(() => {
    setActiveIndex(hits.length > 0 ? 0 : -1);
  }, [hits]);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  function navigate(href: string) {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
    router.push(href);
  }

  function select(hit: SearchHit) {
    navigate(hit.href);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (hits.length === 0) return;
      setOpen(true);
      setActiveIndex((current) => (current + 1) % hits.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (hits.length === 0) return;
      setOpen(true);
      setActiveIndex((current) => (current <= 0 ? hits.length - 1 : current - 1));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (open && activeIndex >= 0 && hits[activeIndex]) {
        select(hits[activeIndex]);
      } else if (trimmed.length >= 2) {
        navigate(searchHref(trimmed));
      }
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
    }
  }

  const showPanel = open;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div
        className={cn(
          "group relative flex items-center gap-3 rounded-xl border bg-[#0f131a]/95 px-3.5 py-3 shadow-[0_18px_48px_rgba(0,0,0,0.28)] backdrop-blur-sm transition-all duration-200",
          open ? "border-accent/45" : "border-line/90 hover:border-accent/30",
        )}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-accent/25 bg-accent-muted text-accent transition-colors group-focus-within:bg-accent/20">
          <Search className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </span>

        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Search players, teams, tournaments..."
          aria-label="Search players, teams and tournaments"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls="hero-search-suggestions"
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          className="h-10 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-ink outline-none placeholder:text-muted/75 sm:text-[15px]"
        />

        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" aria-label="Searching" />}

        {trimmed.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-ink"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <kbd className="hidden shrink-0 items-center gap-1 rounded-md border border-line bg-bg/70 px-2 py-1 text-[10px] font-semibold text-muted sm:inline-flex">
          Ctrl K
        </kbd>
      </div>

      <span
        className={cn(
          "pointer-events-none absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-transparent via-accent/60 to-transparent transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        )}
        aria-hidden
      />

      {showPanel && (
        <div
          id="hero-search-suggestions"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-40 overflow-hidden rounded-xl border border-line bg-[#0d1117]/98 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-xl animate-fade-up"
        >
          <div className="max-h-[min(60vh,420px)] overflow-y-auto overscroll-contain">
            {trimmed.length < 2 && (
              <p className="px-4 py-6 text-center text-xs text-muted">
                Type at least two characters to search players, teams and events.
              </p>
            )}
            {error && <p className="px-4 py-6 text-center text-xs text-live">{error}</p>}
            {trimmed.length >= 2 && !loading && !error && hits.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-muted">
                No matches for &quot;{trimmed}&quot;. Try a nickname, full name or team tag.
              </p>
            )}
            {hits.length > 0 && (
              <SearchSuggestions
                results={results}
                activeIndex={activeIndex}
                onActiveChange={setActiveIndex}
                onSelect={select}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/50 px-4 py-2.5 text-[10px] text-muted">
            <span className="flex items-center gap-1.5">
              <CornerDownLeft className="h-3 w-3 text-accent" /> Enter to open · Arrows to navigate · Esc to close
            </span>
            {trimmed.length >= 2 && (
              <button
                type="button"
                onClick={() => navigate(searchHref(trimmed))}
                className="inline-flex items-center gap-1 font-semibold text-accent transition-colors hover:text-accent-hover"
              >
                All results <ArrowUpRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
