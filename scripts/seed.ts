/**
 * Seeds the database with the committed real-data snapshot (data/seed.json)
 * plus real news headlines (data/news.json) when present.
 *
 * The script is idempotent: re-running updates existing rows and never
 * duplicates records. It never invents values — anything missing from the
 * source snapshot is stored as NULL.
 *
 * Usage: npm run db:seed
 */
import fs from "node:fs/promises";
import path from "node:path";
import { config as loadEnv } from "dotenv";
import { eq, sql } from "drizzle-orm";
import { getDb, closeDb } from "../lib/db";
import {
  matches,
  newsArticles,
  players,
  rankings,
  teamRosters,
  teams,
  tournaments,
} from "../lib/db/schema";

loadEnv({ path: ".env.local" });
loadEnv();

type SeedTeam = {
  slug: string;
  name: string;
  tag: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  logoUrl: string | null;
  website: string | null;
  description: string | null;
  foundedYear: number | null;
  coach: string | null;
  worldRank: number | null;
  rankingPoints: number | null;
  sourceUrl: string | null;
};

type SeedPlayer = {
  slug: string;
  nickname: string;
  fullName: string | null;
  country: string | null;
  countryCode: string | null;
  avatarUrl: string | null;
  teamSlug: string | null;
  role: string | null;
  birthDate: string | null;
  bio: string | null;
  sourceUrl: string;
};

type SeedTournament = {
  slug: string;
  name: string;
  organizer: string | null;
  tier: string | null;
  status: "upcoming" | "ongoing" | "completed";
  startDate: string | null;
  endDate: string | null;
  prizePoolUsd: number | null;
  location: string | null;
  teamCount: number | null;
  logoUrl: string | null;
  winner: string | null;
  runnerUp: string | null;
  sourceUrl: string;
};

type SeedMatch = {
  externalId: string;
  slug: string;
  status: "upcoming" | "completed" | "pending";
  startsAt: string;
  format: string;
  teamASlug: string;
  teamBSlug: string;
  teamAName: string;
  teamBName: string;
  scoreA: number | null;
  scoreB: number | null;
  tournamentName: string | null;
  tournamentSlug: string | null;
  stage: string | null;
  sourceUrl: string | null;
};

type SeedRanking = {
  teamSlug: string;
  rank: number;
  points: number | null;
  region: string | null;
  previousRank: number | null;
  change: number | null;
  rankingDate: string;
};

type SeedFile = {
  meta: Record<string, string>;
  teams: SeedTeam[];
  players: SeedPlayer[];
  tournaments: SeedTournament[];
  matches: SeedMatch[];
  rankings: SeedRanking[];
};

type SeedNews = {
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  url: string;
  imageUrl: string | null;
  source: string;
  author: string | null;
  category: string;
  publishedAt: string;
};

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await fs.readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

async function main() {
  const seed = await readJson<SeedFile>(path.join(process.cwd(), "data", "seed.json"));
  if (!seed) throw new Error("data/seed.json is missing. Run `npm run data:fetch` first.");
  const news = (await readJson<SeedNews[]>(path.join(process.cwd(), "data", "news.json"))) ?? [];

  const db = await getDb();
  console.log(
    `Seeding ${seed.teams.length} teams · ${seed.players.length} players · ${seed.tournaments.length} tournaments · ${seed.matches.length} matches · ${seed.rankings.length} ranking rows`,
  );

  // ── Teams ────────────────────────────────────────────────────────────────
  for (const team of seed.teams) {
    const values = {
      slug: team.slug,
      name: team.name,
      tag: team.tag,
      country: team.country,
      countryCode: team.countryCode,
      region: team.region,
      logoUrl: team.logoUrl,
      website: team.website,
      description: team.description,
      foundedYear: team.foundedYear,
      coach: team.coach,
      worldRank: team.worldRank,
      rankingPoints: team.rankingPoints,
      rankUpdatedAt: team.worldRank ? new Date(`${seed.meta.rankingDate}T00:00:00Z`) : null,
      provider: "liquipedia",
      sourceUrl: team.sourceUrl,
      sourceName: "Liquipedia",
      lastSyncedAt: new Date(),
      updatedAt: new Date(),
    };
    await db
      .insert(teams)
      .values(values)
      .onConflictDoUpdate({
        target: teams.slug,
        set: {
          name: values.name,
          tag: values.tag,
          country: values.country,
          countryCode: values.countryCode,
          region: values.region,
          logoUrl: sql`coalesce(${values.logoUrl}, ${teams.logoUrl})`,
          website: sql`coalesce(${values.website}, ${teams.website})`,
          description: sql`coalesce(${values.description}, ${teams.description})`,
          foundedYear: sql`coalesce(${values.foundedYear}, ${teams.foundedYear})`,
          coach: sql`coalesce(${values.coach}, ${teams.coach})`,
          worldRank: values.worldRank,
          rankingPoints: values.rankingPoints,
          rankUpdatedAt: values.rankUpdatedAt,
          sourceUrl: sql`coalesce(${values.sourceUrl}, ${teams.sourceUrl})`,
          lastSyncedAt: values.lastSyncedAt,
          updatedAt: values.updatedAt,
        },
      });
  }

  const teamRows = await db.select({ id: teams.id, slug: teams.slug }).from(teams);
  const teamIds = new Map(teamRows.map((row) => [row.slug, row.id]));

  // ── Players & active rosters ─────────────────────────────────────────────
  for (const player of seed.players) {
    const teamId = player.teamSlug ? teamIds.get(player.teamSlug) ?? null : null;
    const values = {
      slug: player.slug,
      nickname: player.nickname,
      fullName: player.fullName,
      country: player.country,
      countryCode: player.countryCode,
      avatarUrl: player.avatarUrl,
      teamId,
      role: player.role,
      birthDate: player.birthDate,
      bio: player.bio,
      provider: "liquipedia",
      sourceUrl: player.sourceUrl,
      sourceName: "Liquipedia",
      lastSyncedAt: new Date(),
      updatedAt: new Date(),
    };
    const inserted = await db
      .insert(players)
      .values(values)
      .onConflictDoUpdate({
        target: players.slug,
        set: {
          nickname: values.nickname,
          fullName: sql`coalesce(${values.fullName}, ${players.fullName})`,
          country: values.country,
          countryCode: values.countryCode,
          avatarUrl: sql`coalesce(${values.avatarUrl}, ${players.avatarUrl})`,
          teamId: sql`coalesce(${values.teamId}, ${players.teamId})`,
          role: sql`coalesce(${values.role}, ${players.role})`,
          birthDate: sql`coalesce(${values.birthDate}, ${players.birthDate})`,
          bio: sql`coalesce(${values.bio}, ${players.bio})`,
          sourceUrl: sql`coalesce(${values.sourceUrl}, ${players.sourceUrl})`,
          lastSyncedAt: values.lastSyncedAt,
          updatedAt: values.updatedAt,
        },
      })
      .returning({ id: players.id });
    const playerId = inserted[0]?.id;
    if (teamId && playerId) {
      await db
        .insert(teamRosters)
        .values({
          teamId,
          playerId,
          role: "player",
          isActive: true,
          joinedAt: null,
          source: "Liquipedia",
        })
        .onConflictDoUpdate({
          target: [teamRosters.teamId, teamRosters.playerId, teamRosters.role],
          set: { isActive: true, leftAt: null },
        });
    }
  }

  // ── Tournaments ──────────────────────────────────────────────────────────
  for (const tournament of seed.tournaments) {
    const values = {
      slug: tournament.slug,
      name: tournament.name,
      organizer: tournament.organizer,
      tier: tournament.tier,
      status: tournament.status,
      startDate: tournament.startDate,
      endDate: tournament.endDate,
      prizePoolUsd: tournament.prizePoolUsd,
      currency: "USD",
      location: tournament.location,
      logoUrl: tournament.logoUrl,
      teamCount: tournament.teamCount,
      provider: "liquipedia",
      sourceUrl: tournament.sourceUrl || null,
      sourceName: "Liquipedia",
      lastSyncedAt: new Date(),
      updatedAt: new Date(),
    };
    await db
      .insert(tournaments)
      .values(values)
      .onConflictDoUpdate({
        target: tournaments.slug,
        set: {
          name: values.name,
          organizer: sql`coalesce(${values.organizer}, ${tournaments.organizer})`,
          tier: values.tier,
          status: values.status,
          startDate: sql`coalesce(${values.startDate}, ${tournaments.startDate})`,
          endDate: sql`coalesce(${values.endDate}, ${tournaments.endDate})`,
          prizePoolUsd: sql`coalesce(${values.prizePoolUsd}, ${tournaments.prizePoolUsd})`,
          location: sql`coalesce(${values.location}, ${tournaments.location})`,
          logoUrl: sql`coalesce(${values.logoUrl}, ${tournaments.logoUrl})`,
          teamCount: sql`coalesce(${values.teamCount}, ${tournaments.teamCount})`,
          sourceUrl: sql`coalesce(${values.sourceUrl}, ${tournaments.sourceUrl})`,
          lastSyncedAt: values.lastSyncedAt,
          updatedAt: values.updatedAt,
        },
      });
  }

  const tournamentRows = await db
    .select({ id: tournaments.id, slug: tournaments.slug })
    .from(tournaments);
  const tournamentIds = new Map(tournamentRows.map((row) => [row.slug, row.id]));

  // ── Matches ──────────────────────────────────────────────────────────────
  const usedSlugs = new Set<string>();
  for (const match of seed.matches) {
    let slug = match.slug;
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${match.externalId.split("-")[1] ?? "fixture"}`;
    }
    usedSlugs.add(slug);

    const teamAId = teamIds.get(match.teamASlug) ?? null;
    const teamBId = teamIds.get(match.teamBSlug) ?? null;
    const winnerId =
      match.scoreA !== null && match.scoreB !== null
        ? match.scoreA > match.scoreB
          ? teamAId
          : match.scoreB > match.scoreA
            ? teamBId
            : null
        : null;

    const values = {
      slug,
      externalId: match.externalId,
      provider: "liquipedia",
      status: match.status,
      startsAt: new Date(match.startsAt),
      endedAt: match.status === "completed" ? new Date(match.startsAt) : null,
      format: match.format,
      teamAId,
      teamBId,
      scoreA: match.scoreA,
      scoreB: match.scoreB,
      winnerId,
      tournamentId: match.tournamentSlug ? tournamentIds.get(match.tournamentSlug) ?? null : null,
      stage: match.stage,
      sourceUrl: match.sourceUrl,
      lastSyncedAt: new Date(),
      updatedAt: new Date(),
    };

    await db
      .insert(matches)
      .values(values)
      .onConflictDoUpdate({
        target: [matches.provider, matches.externalId],
        set: {
          slug: values.slug,
          status: values.status,
          startsAt: values.startsAt,
          format: values.format,
          teamAId: values.teamAId,
          teamBId: values.teamBId,
          scoreA: values.scoreA,
          scoreB: values.scoreB,
          winnerId: values.winnerId,
          tournamentId: values.tournamentId,
          stage: values.stage,
          sourceUrl: sql`coalesce(${values.sourceUrl}, ${matches.sourceUrl})`,
          lastSyncedAt: values.lastSyncedAt,
          updatedAt: values.updatedAt,
        },
      });
  }

  // ── Rankings ─────────────────────────────────────────────────────────────
  const source = "Valve Regional Standings";
  const sourceUrl = "https://liquipedia.net/counterstrike/Valve_Regional_Standings";
  for (const ranking of seed.rankings) {
    const teamId = teamIds.get(ranking.teamSlug);
    if (!teamId) continue;
    await db
      .insert(rankings)
      .values({
        teamId,
        rank: ranking.rank,
        points: ranking.points,
        previousRank: ranking.previousRank,
        change: ranking.change,
        region: ranking.region,
        source,
        sourceUrl,
        rankingDate: ranking.rankingDate,
      })
      .onConflictDoUpdate({
        target: [rankings.source, rankings.rankingDate, rankings.teamId],
        set: {
          rank: ranking.rank,
          points: ranking.points,
          previousRank: ranking.previousRank,
          change: ranking.change,
          region: ranking.region,
          sourceUrl,
        },
      });
  }

  // Keep the denormalised team rank columns in sync with the latest snapshot.
  const latestDate = seed.rankings[0]?.rankingDate;
  if (latestDate) {
    await db.execute(sql`
      UPDATE teams t
      SET world_rank = r.rank,
          ranking_points = r.points,
          region = coalesce(t.region, r.region),
          rank_updated_at = ${latestDate}::date
      FROM rankings r
      WHERE r.team_id = t.id AND r.ranking_date = ${latestDate}::date
    `);
  }

  // ── News ─────────────────────────────────────────────────────────────────
  for (const article of news) {
    await db
      .insert(newsArticles)
      .values({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        content: article.content,
        url: article.url,
        imageUrl: article.imageUrl,
        source: article.source,
        author: article.author,
        category: article.category,
        publishedAt: new Date(article.publishedAt),
        fetchedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: newsArticles.url,
        set: {
          title: article.title,
          excerpt: article.excerpt,
          imageUrl: sql`coalesce(${article.imageUrl}, ${newsArticles.imageUrl})`,
          category: article.category,
          fetchedAt: new Date(),
        },
      });
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  const counts = await db.execute(sql`
    SELECT
      (SELECT count(*) FROM teams)::int AS teams,
      (SELECT count(*) FROM players)::int AS players,
      (SELECT count(*) FROM tournaments)::int AS tournaments,
      (SELECT count(*) FROM matches)::int AS matches,
      (SELECT count(*) FROM rankings)::int AS rankings,
      (SELECT count(*) FROM news_articles)::int AS news
  `);
  const row = (counts as unknown as { rows: Array<Record<string, number>> }).rows?.[0];
  console.log("✓ Database seeded:", row ?? "counts unavailable");
  console.log(`  Ranking snapshot: ${seed.meta.rankingDate} (${source})`);
  console.log("  Attribution: Liquipedia (CC-BY-SA 3.0) · Valve Regional Standings");
  await closeDb();
}

main().catch(async (error) => {
  console.error("✗ Seeding failed:", error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
