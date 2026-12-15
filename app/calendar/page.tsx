import Link from "next/link";
import { Clock, Trophy } from "lucide-react";
import {
  CalendarView,
  type CalendarMatch,
  type CalendarTournament,
} from "@/components/calendar/calendar-view";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { getMatchesBetween, getTournamentsInRange } from "@/lib/queries";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Calendar" };

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function parseMonth(value?: string): Date {
  const match = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    if (month >= 0 && month < 12) return new Date(Date.UTC(year, month, 1));
  }
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rawMonth = Array.isArray(params.month) ? params.month[0] : params.month;
  const monthStart = parseMonth(rawMonth);

  const gridStart = new Date(monthStart);
  gridStart.setUTCDate(gridStart.getUTCDate() - ((gridStart.getUTCDay() + 6) % 7) - 1);
  const gridEnd = new Date(monthStart);
  gridEnd.setUTCDate(gridEnd.getUTCDate() + 43);

  const [rawMatches, rawEvents] = await Promise.all([
    getMatchesBetween(gridStart, gridEnd).catch(() => []),
    getTournamentsInRange(iso(gridStart), iso(gridEnd)).catch(() => []),
  ]);

  const matches: CalendarMatch[] = rawMatches.map((m) => ({
    id: m.id,
    slug: m.slug,
    status: m.status,
    startsAt: new Date(m.startsAt).toISOString(),
    format: m.format,
    scoreA: m.scoreA,
    scoreB: m.scoreB,
    stage: m.stage,
    teamAName: m.teamAName,
    teamALogo: m.teamALogo,
    teamBName: m.teamBName,
    teamBLogo: m.teamBLogo,
    tournamentName: m.tournamentName,
    tournamentSlug: m.tournamentSlug,
  }));

  const events: CalendarTournament[] = rawEvents.map((e) => ({
    id: e.id,
    slug: e.slug,
    name: e.name,
    status: e.status,
    tier: e.tier,
    startDate: e.startDate,
    endDate: e.endDate,
    location: e.location,
  }));

  const initialMonth = iso(monthStart).slice(0, 7);
  const initialTodayKey = iso(new Date());

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Schedule"
        title="Calendar"
        description="Interactive monthly, weekly and daily schedule of tracked CS2 fixtures. Select any day to inspect every match in your local timezone."
      />

      <CalendarView
        matches={matches}
        events={events}
        initialMonth={initialMonth}
        initialTodayKey={initialTodayKey}
      />

      <div className="mt-4 flex flex-wrap items-center gap-4 text-[10px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-accent" /> Upcoming
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-live" /> Live
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-line" /> Completed
        </span>
        <span className="ml-auto">Dates and start times rendered in your local timezone</span>
      </div>

      <section className="mt-10">
        <div className="mb-3 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-accent" />
          <h2 className="font-display text-xl font-semibold uppercase tracking-wide">Events in view</h2>
        </div>
        {rawEvents.length > 0 ? (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rawEvents.map((event) => (
              <Link
                key={event.id}
                href={`/tournaments/${event.slug}`}
                className="card card-hover flex items-center gap-3 p-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-[10px] font-bold uppercase text-muted">
                  {event.tier ?? "â€”"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{event.name}</p>
                  <p className="flex items-center gap-1 text-[10px] text-muted">
                    <Clock className="h-3 w-3" />
                    {event.startDate ? formatDate(event.startDate) : "TBD"} â€”{" "}
                    {event.endDate ? formatDate(event.endDate) : "TBD"}
                  </p>
                </div>
                <Badge tone={event.status === "ongoing" ? "live" : event.status === "upcoming" ? "accent" : "muted"}>
                  {event.status}
                </Badge>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Trophy className="h-5 w-5" />}
            title="No events overlap this month"
            description="Browse the tournament archive or move to another month."
            className="py-10"
          />
        )}
      </section>
    </div>
  );
}

