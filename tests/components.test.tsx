/**
 * @vitest-environment jsdom
 */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CalendarView, type CalendarMatch, type CalendarTournament } from "@/components/calendar/calendar-view";
import { MatchCard } from "@/components/matches/match-card";
import { RankingTable } from "@/components/rankings/ranking-table";
import type { MatchListItem } from "@/lib/queries";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/image", () => ({
  default: ({ alt, src }: { alt: string; src: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt} src={src} />
  ),
}));

afterEach(() => {
  cleanup();
  Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
});

describe("RankingTable", () => {
  it("renders rank, team, country, region, points, previous rank and movement", () => {
    render(
      <RankingTable
        rows={[
          {
            rank: 1,
            points: 1985.4,
            previousRank: 2,
            change: 1,
            region: "EU",
            teamName: "Team Vitality",
            teamSlug: "team-vitality",
            teamLogo: null,
            countryCode: "FR",
          },
          {
            rank: 2,
            points: 1920.0,
            previousRank: 1,
            change: -1,
            region: "EU",
            teamName: "MOUZ",
            teamSlug: "mouz",
            teamLogo: null,
            countryCode: "DE",
          },
        ]}
      />,
    );

    expect(screen.getByText("Team Vitality")).toBeInTheDocument();
    expect(screen.getByText("FR")).toBeInTheDocument();
    expect(screen.getByText("1985.4")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("MOUZ")).toBeInTheDocument();
  });
});

describe("MatchCard", () => {
  const sampleMatch: MatchListItem = {
    id: "m-1",
    slug: "vitality-vs-mouz",
    status: "live",
    startsAt: new Date("2026-12-13T18:00:00.000Z"),
    endedAt: null,
    format: "bo3",
    scoreA: 1,
    scoreB: 0,
    stage: "Grand Final",
    streamUrl: null,
    sourceUrl: null,
    provider: "pandascore",
    externalId: "123",
    lastSyncedAt: new Date("2026-12-13T18:10:00.000Z"),
    teamAName: "Team Vitality",
    teamASlug: "team-vitality",
    teamALogo: null,
    teamACountry: "FR",
    teamARank: 1,
    teamBName: "MOUZ",
    teamBSlug: "mouz",
    teamBLogo: null,
    teamBCountry: "DE",
    teamBRank: 2,
    tournamentName: "IEM Katowice",
    tournamentSlug: "iem-katowice",
    tournamentLogo: null,
    tournamentTier: "S",
  };

  it("shows live scores when online", () => {
    Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
    render(<MatchCard match={sampleMatch} />);
    expect(screen.getByText("Live")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();
    expect(screen.getByText("IEM Katowice")).toBeInTheDocument();
  });

  it("hides live scores and flags cached state when offline", () => {
    Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
    render(<MatchCard match={sampleMatch} />);
    expect(screen.getByText("Cached")).toBeInTheDocument();
    expect(screen.queryByText("Live")).not.toBeInTheDocument();
  });
});

describe("CalendarView", () => {
  const matches: CalendarMatch[] = [
    {
      id: "c-1",
      slug: "faze-vs-navi",
      status: "upcoming",
      startsAt: "2026-12-15T16:00:00.000Z",
      format: "bo3",
      scoreA: null,
      scoreB: null,
      stage: "Quarterfinal",
      teamAName: "FaZe Clan",
      teamALogo: null,
      teamBName: "Natus Vincere",
      teamBLogo: null,
      tournamentName: "BLAST Premier",
      tournamentSlug: "blast-premier",
    },
    {
      id: "c-2",
      slug: "g2-vs-spirit",
      status: "upcoming",
      startsAt: "2026-12-16T19:00:00.000Z",
      format: "bo3",
      scoreA: null,
      scoreB: null,
      stage: "Group A",
      teamAName: "G2 Esports",
      teamALogo: null,
      teamBName: "Team Spirit",
      teamBLogo: null,
      tournamentName: "ESL Pro League",
      tournamentSlug: "esl-pro-league",
    },
  ];
  const events: CalendarTournament[] = [
    {
      id: "t-1",
      slug: "blast-premier",
      name: "BLAST Premier",
      status: "upcoming",
      tier: "S",
      startDate: "2026-12-14",
      endDate: "2026-12-18",
      location: "Copenhagen",
    },
  ];

  it("switches between Month, Week and Day views and filters by tournament", () => {
    render(
      <CalendarView
        matches={matches}
        events={events}
        initialMonth="2026-12"
        initialTodayKey="2026-12-15"
      />,
    );

    expect(screen.getByRole("tab", { name: "month" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getAllByText(/FaZe Clan/).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("tab", { name: "week" }));
    expect(screen.getByRole("tab", { name: "week" })).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("tab", { name: "day" }));
    expect(screen.getByRole("tab", { name: "day" })).toHaveAttribute("aria-selected", "true");

    const select = screen.getByLabelText("Filter by tournament");
    fireEvent.change(select, { target: { value: "esl-pro-league" } });
    expect(screen.queryByText(/FaZe Clan/)).not.toBeInTheDocument();
  });
});
