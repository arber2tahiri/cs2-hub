"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CornerDownLeft, Database, Loader2, Search, X } from "lucide-react";
import { SearchSuggestions } from "@/components/search/search-suggestions";
import { useSearchResults } from "@/components/search/use-search-results";
import { buildSearchHits, hasSearchResults, searchHref, type SearchHit } from "@/lib/search-client";
import { cn } from "@/lib/utils";

export function SearchDialog({ triggerClassName }: { triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { results, loading, error } = useSearchResults(query);
  const hits = useMemo(() => buildSearchHits(results), [results]);
  const trimmed = query.trim();

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
      if (event.key === "/" && !open) {
        const target = event.target as HTMLElement | null;
        if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (open) {
      const timer = setTimeout(() => inputRef.current?.focus(), 30);
      document.body.style.overflow = "hidden";
      return () => {
        clearTimeout(timer);
        document.body.style.overflow = "";
      };
    }
    document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    setActiveIndex(hits.length > 0 ? 0 : -1);
  }, [hits]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery("");
      setActiveIndex(-1);
      router.push(href);
    },
    [router],
  );

  const select = (hit: SearchHit) => go(hit.href);

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (hits.length === 0) return;
      setActiveIndex((current) => (current + 1) % hits.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (hits.length === 0) return;
      setActiveIndex((current) => (current <= 0 ? hits.length - 1 : current - 1));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && hits[activeIndex]) {
        select(hits[activeIndex]);
      } else if (trimmed.length >= 2) {
        go(searchHref(trimmed));
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "flex items-center gap-2 rounded-lg border border-line bg-surface/70 px-3 text-xs text-muted transition-colors hover:border-accent/40 hover:text-ink",
          triggerClassName,
        )}
        aria-label="Search"
      >
        <Search className="h-4 w-4 shrink-0" />
        <span className="hidden xl:inline">Search players, teams, tournaments...</span>
        <kbd className="ml-auto hidden rounded border border-line bg-elevated px-1.5 py-0.5 text-[9px] font-semibold text-muted 2xl:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/75 p-3 pt-[8vh] backdrop-blur-sm sm:p-4">
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            aria-label="Close search"
            onClick={() => setOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Global search"
            className="relative z-10 flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-line bg-[#0d1117] shadow-[0_30px_90px_rgba(0,0,0,0.6)] animate-fade-up"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-5 w-5 shrink-0 text-accent" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Search players, teams, tournaments..."
                className="h-8 min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
                autoComplete="off"
                spellCheck={false}
                aria-label="Global search query"
              />
              {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-accent" />}
              {trimmed.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  className="rounded p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-muted transition-colors hover:bg-elevated hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-[180px] flex-1 overflow-y-auto overscroll-contain">
              {trimmed.length < 2 && (
                <p className="px-4 py-10 text-center text-xs text-muted">
                  Type at least two characters. Search covers players, teams, tournaments, matches and headlines.
                </p>
              )}
              {error && <p className="px-4 py-10 text-center text-xs text-live">{error}</p>}
              {trimmed.length >= 2 && !loading && !error && !hasSearchResults(results) && (
                <p className="px-4 py-10 text-center text-xs text-muted">
                  No results for &quot;{trimmed}&quot;. Try a nickname, full name or team tag.
                </p>
              )}
              {hits.length > 0 && (
                <SearchSuggestions
                  results={results}
                  activeIndex={activeIndex}
                  onActiveChange={setActiveIndex}
                  onSelect={select}
                  dense
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface/50 px-4 py-2.5 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3 w-3 text-accent" /> Real data · Arrows to navigate · Esc to close
              </span>
              <div className="flex items-center gap-4">
                <span className="hidden items-center gap-1 sm:inline-flex">
                  <CornerDownLeft className="h-3 w-3" /> Open
                </span>
                {trimmed.length >= 2 && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 font-semibold text-accent transition-colors hover:text-accent-hover"
                    onClick={() => go(searchHref(trimmed))}
                  >
                    View all results <ArrowUpRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
