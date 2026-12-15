"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Loader2,
  Newspaper,
  Search,
  Swords,
  Trophy,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { ENTITY_LIMIT } from "@/lib/search-client";
import { cn } from "@/lib/utils";

type Results = {
  teams: Array<{ name: string; slug: string; logoUrl: string | null; worldRank: number | null }>;
  players: Array<{ nickname: string; slug: string; avatarUrl: string | null; teamName: string | null }>;
  tournaments: Array<{ name: string; slug: string; logoUrl: string | null; status: string }>;
  matches: Array<{ slug: string; startsAt: string; status: string; teamAName: string | null; teamBName: string | null }>;
  news: Array<{ title: string; slug: string; source: string }>;
};

const empty: Results = { teams: [], players: [], tournaments: [], matches: [], news: [] };

export function SearchDialog({ triggerClassName }: { triggerClassName?: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Results>(empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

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
      setTimeout(() => inputRef.current?.focus(), 30);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(empty);
      setError(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Search failed");
        setResults((await res.json()) as Results);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setError("Search is temporarily unavailable.");
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery("");
      router.push(href);
    },
    [router],
  );

  const hasResults =
    results.teams.length + results.players.length + results.tournaments.length + results.matches.length + results.news.length >
    0;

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
        <span className="hidden 2xl:inline">Search teams, players, events…</span>
        <kbd className="ml-auto hidden rounded border border-line bg-elevated px-1.5 py-0.5 text-[9px] font-semibold text-muted 2xl:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/70 p-4 pt-[10vh] backdrop-blur-sm">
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
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-xl border border-line bg-bg shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="h-5 w-5 text-muted" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && query.trim().length >= 2) {
                    go(`/search?q=${encodeURIComponent(query.trim())}`);
                  }
                }}
                placeholder="Search teams, players, tournaments, matches, news…"
                className="h-8 w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
                autoComplete="off"
              />
              {loading && <Loader2 className="h-4 w-4 animate-spin text-muted" />}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 text-muted hover:bg-elevated hover:text-ink"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-2">
              {query.trim().length < 2 && (
                <p className="px-3 py-6 text-center text-xs text-muted">
                  Type at least two characters. Tip: press <kbd className="rounded border border-line px-1">Ctrl</kbd>{" "}
                  + <kbd className="rounded border border-line px-1">K</kbd> anywhere.
                </p>
              )}
              {error && <p className="px-3 py-6 text-center text-xs text-red-400">{error}</p>}
              {query.trim().length >= 2 && !loading && !hasResults && !error && (
                <p className="px-3 py-6 text-center text-xs text-muted">
                  No results for “{query.trim()}”. Try a team tag or event name.
                </p>
              )}

              {results.teams.length > 0 && (
                <Group icon={<Users className="h-3.5 w-3.5" />} title="Teams">
                  {results.teams.slice(0, ENTITY_LIMIT).map((team) => (
                    <Row key={team.slug} onClick={() => go(`/teams/${team.slug}`)}>
                      <span className="truncate">{team.name}</span>
                      {team.worldRank !== null && (
                        <span className="text-[10px] text-muted">#{team.worldRank}</span>
                      )}
                    </Row>
                  ))}
                </Group>
              )}
              {results.players.length > 0 && (
                <Group icon={<UserRound className="h-3.5 w-3.5" />} title="Players">
                  {results.players.slice(0, ENTITY_LIMIT).map((player) => (
                    <Row key={player.slug} onClick={() => go(`/players/${player.slug}`)}>
                      <span className="truncate">{player.nickname}</span>
                      <span className="text-[10px] text-muted">{player.teamName ?? "Free agent"}</span>
                    </Row>
                  ))}
                </Group>
              )}
              {results.tournaments.length > 0 && (
                <Group icon={<Trophy className="h-3.5 w-3.5" />} title="Tournaments">
                  {results.tournaments.slice(0, ENTITY_LIMIT).map((tournament) => (
                    <Row key={tournament.slug} onClick={() => go(`/tournaments/${tournament.slug}`)}>
                      <span className="truncate">{tournament.name}</span>
                      <span className="text-[10px] capitalize text-muted">{tournament.status}</span>
                    </Row>
                  ))}
                </Group>
              )}
              {results.matches.length > 0 && (
                <Group icon={<Swords className="h-3.5 w-3.5" />} title="Matches">
                  {results.matches.slice(0, ENTITY_LIMIT).map((match) => (
                    <Row key={match.slug} onClick={() => go(`/matches/${match.slug}`)}>
                      <span className="truncate">
                        {match.teamAName ?? "TBD"} vs {match.teamBName ?? "TBD"}
                      </span>
                      <span className="text-[10px] text-muted">
                        {new Date(match.startsAt).toLocaleDateString()}
                      </span>
                    </Row>
                  ))}
                </Group>
              )}
              {results.news.length > 0 && (
                <Group icon={<Newspaper className="h-3.5 w-3.5" />} title="News">
                  {results.news.slice(0, ENTITY_LIMIT).map((article) => (
                    <Row key={article.slug} onClick={() => go(`/news/${article.slug}`)}>
                      <span className="line-clamp-1">{article.title}</span>
                      <span className="shrink-0 text-[10px] text-muted">{article.source}</span>
                    </Row>
                  ))}
                </Group>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-surface/50 px-4 py-2 text-[10px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3 w-3" /> Real data from Liquipedia & Valve
              </span>
              {query.trim().length >= 2 && (
                <button
                  type="button"
                  className="font-semibold text-accent hover:text-accent-hover"
                  onClick={() => go(`/search?q=${encodeURIComponent(query.trim())}`)}
                >
                  View all results →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Group({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-1">
      <p className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">
        {icon}
        {title}
      </p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-ink/85 transition-colors hover:bg-elevated hover:text-ink"
    >
      {children}
    </button>
  );
}
