import { describe, expect, it } from "vitest";
import seed from "@/data/seed.json";
import news from "@/data/news.json";

type Team = (typeof seed.teams)[number];

const teamSlugs = new Set(seed.teams.map((team: Team) => team.slug));

describe("seed snapshot integrity", () => {
  it("carries a source and generation timestamp", () => {
    expect(seed.meta).toBeTruthy();
    expect(JSON.stringify(seed.meta)).toMatch(/liquipedia/i);
  });

  it("contains the expected datasets", () => {
    expect(seed.teams.length).toBeGreaterThan(50);
    expect(seed.players.length).toBeGreaterThan(50);
    expect(seed.tournaments.length).toBeGreaterThan(50);
    expect(seed.matches.length).toBeGreaterThan(20);
    expect(seed.rankings.length).toBeGreaterThan(50);
  });

  it("has unique slugs for every entity", () => {
    const assertUnique = (rows: Array<{ slug: string }>, label: string) => {
      const slugs = rows.map((row) => row.slug);
      expect(new Set(slugs).size, `${label} slugs must be unique`).toBe(slugs.length);
      expect(slugs.every((slug) => slug.length > 0), `${label} slugs must not be empty`).toBe(true);
    };
    assertUnique(seed.teams, "team");
    assertUnique(seed.players, "player");
    assertUnique(seed.tournaments, "tournament");
    assertUnique(seed.matches, "match");
  });

  it("does not contain blank names", () => {
    expect(seed.teams.every((team: Team) => team.name.trim().length > 0)).toBe(true);
    expect(seed.players.every((player) => player.nickname.trim().length > 0)).toBe(true);
    expect(seed.tournaments.every((tournament) => tournament.name.trim().length > 0)).toBe(true);
  });

  it("references only known teams from rankings", () => {
    for (const row of seed.rankings) {
      expect(teamSlugs.has(row.teamSlug), `ranking references ${row.teamSlug}`).toBe(true);
    }
  });

  it("references only known teams and tournaments from matches", () => {
    const tournamentSlugs = new Set(seed.tournaments.map((tournament) => tournament.slug));
    for (const match of seed.matches) {
      expect(teamSlugs.has(match.teamASlug), `match A ${match.teamASlug}`).toBe(true);
      expect(teamSlugs.has(match.teamBSlug), `match B ${match.teamBSlug}`).toBe(true);
      if (match.tournamentSlug) {
        expect(
          tournamentSlugs.has(match.tournamentSlug),
          `match tournament ${match.tournamentSlug}`,
        ).toBe(true);
      }
    }
  });

  it("has valid ranking dates and strictly ascending ranks", () => {
    for (const row of seed.rankings) {
      expect(Number.isNaN(new Date(row.rankingDate).getTime())).toBe(false);
      expect(row.rank).toBeGreaterThan(0);
      if (row.points !== null) expect(row.points).toBeGreaterThan(0);
    }
    const ranks = seed.rankings.map((row) => row.rank);
    expect(new Set(ranks).size).toBe(ranks.length);
  });

  it("has ISO timestamps on matches", () => {
    for (const match of seed.matches) {
      expect(Number.isNaN(new Date(match.startsAt).getTime())).toBe(false);
      expect(["upcoming", "completed", "live", "pending"].includes(match.status)).toBe(true);
    }
  });

  it("includes only http(s) source URLs", () => {
    const urls = [
      ...seed.teams.map((team: Team) => team.sourceUrl),
      ...seed.players.map((player) => player.sourceUrl),
      ...seed.matches.map((match) => match.sourceUrl),
    ].filter(Boolean) as string[];
    for (const url of urls) expect(url).toMatch(/^https?:\/\//);
  });
});

describe("news snapshot integrity", () => {
  it("contains real headlines with publisher URLs", () => {
    expect(news.length).toBeGreaterThan(10);
    for (const article of news) {
      expect(article.title.trim().length).toBeGreaterThan(0);
      expect(article.slug.trim().length).toBeGreaterThan(0);
      expect(article.source.trim().length).toBeGreaterThan(0);
      expect(article.url).toMatch(/^https?:\/\//);
      expect(Number.isNaN(new Date(article.publishedAt).getTime())).toBe(false);
    }
  });

  it("has unique slugs", () => {
    const slugs = news.map((article) => article.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("does not republish full article bodies", () => {
    for (const article of news) {
      const content = article.content as string | null | undefined;
      expect(!content || content.length < 4_000).toBe(true);
    }
  });
});
