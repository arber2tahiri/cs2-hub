"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Globe,
  Trophy,
} from "lucide-react";
import { Badge, StatusBadge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { EntityImage } from "@/components/ui/entity-image";
import { cn } from "@/lib/utils";

export type CalendarMatch = {
  id: string;
  slug: string;
  status: string;
  startsAt: string;
  format: string;
  scoreA: number | null;
  scoreB: number | null;
  stage: string | null;
  teamAName: string | null;
  teamALogo: string | null;
  teamBName: string | null;
  teamBLogo: string | null;
  tournamentName: string | null;
  tournamentSlug: string | null;
};

export type CalendarTournament = {
  id: string;
  slug: string;
  name: string;
  status: string;
  tier: string | null;
  startDate: string | null;
  endDate: string | null;
  location: string | null;
};

type ViewMode = "month" | "week" | "day";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function toUtcDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDaysLocal(date: Date, days: number): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  return copy;
}

function startOfWeekMonday(date: Date): Date {
  const day = (date.getDay() + 6) % 7;
  return addDaysLocal(date, -day);
}

function formatLocalTime(iso: string, mounted: boolean): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "TBD";
  if (!mounted) {
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  }
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(d);
}

function formatDayHeading(date: Date, mounted: boolean): string {
  if (!mounted) {
    return `${WEEKDAYS[(date.getDay() + 6) % 7]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
  }
  return new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function CalendarView({
  matches,
  events,
  initialMonth,
  initialTodayKey,
}: {
  matches: CalendarMatch[];
  events: CalendarTournament[];
  initialMonth: string; // YYYY-MM
  initialTodayKey: string; // YYYY-MM-DD
}) {
  const [mounted, setMounted] = useState(false);
  const [view, setView] = useState<ViewMode>("month");
  const [tournamentSlug, setTournamentSlug] = useState("");
  const [selectedKey, setSelectedKey] = useState<string>(() => {
    const [y, m] = initialMonth.split("-").map(Number);
    if (initialTodayKey.startsWith(initialMonth)) return initialTodayKey;
    return `${y}-${String(m).padStart(2, "0")}-01`;
  });
  const [timezone, setTimezone] = useState<string>("UTC");
  const [todayKey, setTodayKey] = useState<string>(initialTodayKey);

  useEffect(() => {
    setMounted(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) setTimezone(tz);
    } catch {
      // keep UTC fallback
    }
    const localToday = toLocalDateKey(new Date());
    setTodayKey(localToday);
    if (localToday.startsWith(initialMonth)) {
      setSelectedKey(localToday);
    }
  }, [initialMonth]);

  const tournamentOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of matches) {
      if (m.tournamentSlug && m.tournamentName) map.set(m.tournamentSlug, m.tournamentName);
    }
    for (const e of events) {
      map.set(e.slug, e.name);
    }
    return Array.from(map.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [matches, events]);

  const filteredMatches = useMemo(() => {
    if (!tournamentSlug) return matches;
    return matches.filter((m) => m.tournamentSlug === tournamentSlug);
  }, [matches, tournamentSlug]);

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarMatch[]>();
    for (const match of filteredMatches) {
      const d = new Date(match.startsAt);
      const key = mounted ? toLocalDateKey(d) : toUtcDateKey(d);
      const list = map.get(key) ?? [];
      list.push(match);
      map.set(key, list);
    }
    return map;
  }, [filteredMatches, mounted]);

  const selectedDate = useMemo(() => parseDateKey(selectedKey), [selectedKey]);

  const [monthYear, monthNum] = initialMonth.split("-").map(Number);
  const monthStart = useMemo(() => new Date(monthYear, (monthNum || 1) - 1, 1), [monthYear, monthNum]);

  const monthDays = useMemo(() => {
    const firstGridDay = startOfWeekMonday(monthStart);
    return Array.from({ length: 42 }, (_, i) => addDaysLocal(firstGridDay, i));
  }, [monthStart]);

  const weekDays = useMemo(() => {
    const weekStart = startOfWeekMonday(selectedDate);
    return Array.from({ length: 7 }, (_, i) => addDaysLocal(weekStart, i));
  }, [selectedDate]);

  const selectedDayMatches = byDay.get(selectedKey) ?? [];
  const selectedDayEvents = useMemo(() => {
    return events.filter((e) => {
      if (tournamentSlug && e.slug !== tournamentSlug) return false;
      if (!e.startDate) return false;
      const end = e.endDate ?? e.startDate;
      return e.startDate <= selectedKey && end >= selectedKey;
    });
  }, [events, selectedKey, tournamentSlug]);

  const prevMonthParam = useMemo(() => {
    const d = new Date(Date.UTC(monthYear, (monthNum || 1) - 2, 1));
    return d.toISOString().slice(0, 7);
  }, [monthYear, monthNum]);

  const nextMonthParam = useMemo(() => {
    const d = new Date(Date.UTC(monthYear, monthNum || 1, 1));
    return d.toISOString().slice(0, 7);
  }, [monthYear, monthNum]);

  const monthMatchCount = useMemo(() => {
    return filteredMatches.filter((m) => {
      const d = new Date(m.startsAt);
      const key = mounted ? toLocalDateKey(d) : toUtcDateKey(d);
      return key.startsWith(initialMonth);
    }).length;
  }, [filteredMatches, initialMonth, mounted]);

  function shiftDay(days: number) {
    const target = addDaysLocal(selectedDate, days);
    const key = toLocalDateKey(target);
    setSelectedKey(key);
  }

  return (
    <div className="space-y-6">
      {/* Toolbar: View Switcher, Tournament Filter, Navigation & Local Timezone */}
      <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-line bg-bg/70 p-0.5" role="tablist" aria-label="Calendar view">
            {(["month", "week", "day"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={view === mode}
                onClick={() => setView(mode)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                  view === mode
                    ? "bg-accent text-[#0B0E13]"
                    : "text-muted hover:text-ink",
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {view === "month" ? (
              <>
                <Link
                  href={`/calendar?month=${prevMonthParam}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-ink hover:border-accent/40"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </Link>
                <Link
                  href="/calendar"
                  onClick={() => setSelectedKey(todayKey)}
                  className="inline-flex h-8 items-center rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-muted hover:text-ink"
                >
                  Today
                </Link>
                <Link
                  href={`/calendar?month=${nextMonthParam}`}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-ink hover:border-accent/40"
                  aria-label="Next month"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => shiftDay(view === "week" ? -7 : -1)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-ink hover:border-accent/40"
                  aria-label={view === "week" ? "Previous week" : "Previous day"}
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKey(todayKey)}
                  className="inline-flex h-8 items-center rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-muted hover:text-ink"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => shiftDay(view === "week" ? 7 : 1)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface/60 px-2.5 text-xs font-semibold text-ink hover:border-accent/40"
                  aria-label={view === "week" ? "Next week" : "Next day"}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="relative flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-muted" />
            <select
              value={tournamentSlug}
              onChange={(e) => setTournamentSlug(e.target.value)}
              aria-label="Filter by tournament"
              className="h-9 max-w-[16rem] rounded-lg border border-line bg-bg/70 px-2.5 text-xs outline-none focus:border-accent/50"
            >
              <option value="">All tournaments</option>
              {tournamentOptions.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/50 px-2.5 py-1.5 text-[10px] font-semibold text-muted">
            <Globe className="h-3.5 w-3.5 text-accent" />
            <span suppressHydrationWarning>{timezone}</span>
          </span>
        </div>
      </div>

      {/* Header bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-accent" />
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide">
            {view === "day"
              ? formatDayHeading(selectedDate, mounted)
              : view === "week"
                ? `Week of ${formatDayHeading(weekDays[0], mounted)}`
                : `${MONTHS[(monthNum || 1) - 1]} ${monthYear}`}
          </h2>
        </div>
        <p className="text-xs text-muted">
          {monthMatchCount} match{monthMatchCount === 1 ? "" : "es"} this month · {events.length} event
          {events.length === 1 ? "" : "s"} overlapping
        </p>
      </div>

      {/* MONTH VIEW */}
      {view === "month" && (
        <div className="card overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-surface/60">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2.5 text-center text-[9px] font-bold uppercase tracking-wider text-muted sm:text-[10px]"
              >
                <span className="hidden sm:inline">{day}</span>
                <span className="sm:hidden">{day[0]}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthDays.map((date, index) => {
              const key = toLocalDateKey(date);
              const dayMatches = byDay.get(key) ?? [];
              const inMonth = date.getMonth() === monthStart.getMonth();
              const isToday = key === todayKey;
              const isSelected = key === selectedKey;

              return (
                <div
                  key={key}
                  onClick={() => setSelectedKey(key)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedKey(key);
                    }
                  }}
                  aria-label={`${key}, ${dayMatches.length} matches`}
                  aria-pressed={isSelected}
                  className={cn(
                    "min-h-[88px] cursor-pointer border-b border-r border-line/50 p-1.5 text-left transition-colors sm:min-h-[120px] sm:p-2",
                    index % 7 === 6 && "border-r-0",
                    index >= 35 && "border-b-0",
                    !inMonth && "bg-bg/40",
                    dayMatches.length > 0 && "bg-surface/35",
                    isSelected && "ring-1 ring-inset ring-accent bg-accent-muted/15",
                  )}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={cn(
                        "flex h-5 min-w-5 items-center justify-center rounded text-[11px] font-bold tabular-nums",
                        isToday
                          ? "bg-accent px-1 text-[#0B0E13]"
                          : isSelected
                            ? "border border-accent/60 px-1 text-accent"
                            : inMonth
                              ? "text-ink/85"
                              : "text-muted/50",
                      )}
                    >
                      {date.getDate()}
                    </span>
                    {dayMatches.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-elevated px-1 py-0.5 text-[9px] font-bold text-accent">
                        {dayMatches.length}
                      </span>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    {dayMatches.slice(0, 2).map((match) => (
                      <Link
                        key={match.id}
                        href={`/matches/${match.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        title={`${match.teamAName ?? "TBD"} vs ${match.teamBName ?? "TBD"}`}
                        className={cn(
                          "block truncate rounded border-l-2 bg-elevated/70 px-1 py-0.5 text-[9px] leading-tight transition-colors hover:bg-elevated",
                          match.status === "live"
                            ? "border-live text-live"
                            : match.status === "completed"
                              ? "border-line text-muted"
                              : "border-accent/70 text-ink/85",
                        )}
                      >
                        <span className="hidden font-semibold tabular-nums sm:inline" suppressHydrationWarning>
                          {formatLocalTime(match.startsAt, mounted)}{" "}
                        </span>
                        {match.teamAName ?? "TBD"} <span className="text-muted">v</span>{" "}
                        {match.teamBName ?? "TBD"}
                      </Link>
                    ))}
                    {dayMatches.length > 2 && (
                      <span className="block px-1 text-[9px] font-semibold text-accent">
                        +{dayMatches.length - 2} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {view === "week" && (
        <div className="grid gap-3 md:grid-cols-7">
          {weekDays.map((date) => {
            const key = toLocalDateKey(date);
            const dayMatches = byDay.get(key) ?? [];
            const isToday = key === todayKey;
            const isSelected = key === selectedKey;
            return (
              <div
                key={key}
                onClick={() => setSelectedKey(key)}
                className={cn(
                  "card flex cursor-pointer flex-col overflow-hidden transition-colors",
                  isSelected && "border-accent/60",
                )}
              >
                <div
                  className={cn(
                    "flex items-center justify-between border-b border-line/60 px-3 py-2",
                    isToday ? "bg-accent-muted/30" : "bg-surface/60",
                  )}
                >
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                      {WEEKDAYS[(date.getDay() + 6) % 7]}
                    </p>
                    <p className={cn("font-display text-lg font-bold", isToday && "text-accent")}>
                      {date.getDate()} {MONTHS[date.getMonth()].slice(0, 3)}
                    </p>
                  </div>
                  {dayMatches.length > 0 && <Badge tone="accent">{dayMatches.length}</Badge>}
                </div>
                <div className="flex-1 space-y-2 p-2.5">
                  {dayMatches.length > 0 ? (
                    dayMatches.map((m) => (
                      <Link
                        key={m.id}
                        href={`/matches/${m.slug}`}
                        onClick={(e) => e.stopPropagation()}
                        className="block rounded-lg border border-line/70 bg-bg/50 p-2 text-xs transition-colors hover:border-accent/50"
                      >
                        <div className="mb-1 flex items-center justify-between gap-1 text-[10px] text-muted">
                          <span className="font-semibold tabular-nums text-accent" suppressHydrationWarning>
                            {formatLocalTime(m.startsAt, mounted)}
                          </span>
                          <span className="uppercase">{m.format}</span>
                        </div>
                        <p className="truncate font-semibold">{m.teamAName ?? "TBD"}</p>
                        <p className="truncate text-ink/75">{m.teamBName ?? "TBD"}</p>
                        {m.tournamentName && (
                          <p className="mt-1 truncate text-[10px] text-muted">{m.tournamentName}</p>
                        )}
                      </Link>
                    ))
                  ) : (
                    <p className="py-6 text-center text-[11px] text-muted">No matches</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SELECTED DAY AGENDA (Always shown in Day view, and as interactive detail drawer in Month/Week view) */}
      <section className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line/60 pb-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
              {view === "day" ? "Daily schedule" : "Selected date"}
            </p>
            <h3 className="font-display text-xl font-bold uppercase tracking-wide" suppressHydrationWarning>
              {formatDayHeading(selectedDate, mounted)}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone="muted">
              {selectedDayMatches.length} match{selectedDayMatches.length === 1 ? "" : "es"}
            </Badge>
            <Link
              href={`/matches?from=${selectedKey}&to=${selectedKey}`}
              className="text-xs font-semibold text-accent hover:text-accent-hover"
            >
              Open in match center →
            </Link>
          </div>
        </div>

        {selectedDayMatches.length > 0 ? (
          <div className="divide-y divide-line/60">
            {selectedDayMatches.map((m) => (
              <Link
                key={m.id}
                href={`/matches/${m.slug}`}
                className="group flex flex-wrap items-center gap-3 py-3 transition-colors hover:bg-elevated/30 sm:flex-nowrap sm:px-2"
              >
                <div className="flex w-24 shrink-0 items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-muted" />
                  <span className="text-xs font-semibold tabular-nums" suppressHydrationWarning>
                    {formatLocalTime(m.startsAt, mounted)}
                  </span>
                </div>
                <StatusBadge status={m.status} />
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <EntityImage src={m.teamALogo} alt={m.teamAName ?? "TBD"} size={22} />
                  <span className="truncate text-sm font-semibold">{m.teamAName ?? "TBD"}</span>
                  <span className="text-xs font-bold tabular-nums text-muted">
                    {m.scoreA !== null && m.scoreB !== null ? `${m.scoreA} : ${m.scoreB}` : "vs"}
                  </span>
                  <span className="truncate text-sm font-semibold">{m.teamBName ?? "TBD"}</span>
                  <EntityImage src={m.teamBLogo} alt={m.teamBName ?? "TBD"} size={22} />
                </div>
                <div className="flex shrink-0 items-center gap-2 text-[11px] text-muted">
                  <span className="hidden max-w-[14rem] truncate md:inline">
                    {m.tournamentName ?? "Tournament TBD"}
                  </span>
                  <Badge tone="muted">{m.format.toUpperCase()}</Badge>
                  <ArrowUpRight className="h-4 w-4 text-muted group-hover:text-accent" />
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarDays className="h-5 w-5" />}
            title="No matches scheduled on this day"
            description="Select another highlighted day or clear the tournament filter to browse upcoming fixtures."
            className="border-0 bg-transparent py-8"
          />
        )}

        {selectedDayEvents.length > 0 && (
          <div className="mt-4 border-t border-line/60 pt-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted">
              Active tournaments on {selectedKey}
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedDayEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/tournaments/${ev.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface/60 px-2.5 py-1.5 text-xs font-medium hover:border-accent/40 hover:text-accent"
                >
                  <Trophy className="h-3.5 w-3.5 text-accent" />
                  {ev.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
