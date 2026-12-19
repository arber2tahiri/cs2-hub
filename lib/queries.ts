import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, lte, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/lib/db";
import {
  favoriteMatches,
  favoritePlayers,
  favoriteTeams,
  favoriteTournaments,
  matchMaps,
  matches,
  newsArticles,
  notificationPreferences,
  notifications,
  playerMatchStats,
  players,
  rankings,
  syncLogs,
  teamRosters,
  teams,
  tournamentTeams,
  tournaments,
  users,
} from "@/lib/db/schema";
import { PAGE_SIZE } from "@/lib/constants";

const teamA = alias(teams, "team_a");
const teamB = alias(teams, "team_b");

function matchColumns() {
  return {
    id: matches.id,
    slug: matches.slug,
    status: matches.status,
    startsAt: matches.startsAt,
    endedAt: matches.endedAt,
    format: matches.format,
    scoreA: matches.scoreA,
    scoreB: matches.scoreB,
    stage: matches.stage,
    streamUrl: matches.streamUrl,
    sourceUrl: matches.sourceUrl,
    provider: matches.provider,
    externalId: matches.externalId,
    lastSyncedAt: matches.lastSyncedAt,
    teamAName: teamA.name,
    teamASlug: teamA.slug,
    teamALogo: teamA.logoUrl,
    teamACountry: teamA.countryCode,
    teamARank: teamA.worldRank,
    teamBName: teamB.name,
    teamBSlug: teamB.slug,
    teamBLogo: teamB.logoUrl,
    teamBCountry: teamB.countryCode,
    teamBRank: teamB.worldRank,
    tournamentName: tournaments.name,
    tournamentSlug: tournaments.slug,
    tournamentLogo: tournaments.logoUrl,
    tournamentTier: tournaments.tier,
  };
}

export type MatchListItem = {
  id: string;
  slug: string;
  status: string;
  startsAt: Date;
  endedAt: Date | null;
  format: string;
  scoreA: number | null;
  scoreB: number | null;
  stage: string | null;
  streamUrl: string | null;
  sourceUrl: string | null;
  provider: string;
  externalId: string | null;
  lastSyncedAt: Date | null;
  teamAName: string | null;
  teamASlug: string | null;
  teamALogo: string | null;
  teamACountry: string | null;
  teamARank: number | null;
  teamBName: string | null;
  teamBSlug: string | null;
  teamBLogo: string | null;
  teamBCountry: string | null;
  teamBRank: number | null;
  tournamentName: string | null;
  tournamentSlug: string | null;
  tournamentLogo: string | null;
  tournamentTier: string | null;
};

export async function getLiveMatches(): Promise<MatchListItem[]> {
  const db = await getDb();
  return db
    .select(matchColumns())
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(eq(matches.status, "live"))
    .orderBy(asc(matches.startsAt))
    .limit(12);
}

export async function getUpcomingMatches(limit = 8): Promise<MatchListItem[]> {
  const db = await getDb();
  return db
    .select(matchColumns())
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(and(eq(matches.status, "upcoming"), gte(matches.startsAt, new Date(Date.now() - 3 * 60 * 60 * 1000))))
    .orderBy(asc(matches.startsAt))
    .limit(limit);
}

export async function getRecentMatches(limit = 8): Promise<MatchListItem[]> {
  const db = await getDb();
  return db
    .select(matchColumns())
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(eq(matches.status, "completed"))
    .orderBy(desc(matches.startsAt))
    .limit(limit);
}

export type MatchFilters = {
  status?: string;
  tournament?: string;
  team?: string;
  from?: string;
  to?: string;
  search?: string;
  sort?: "date-asc" | "date-desc" | "recent";
  page?: number;
  pageSize?: number;
};

export async function getMatches(filters: MatchFilters = {}): Promise<{
  items: MatchListItem[];
  total: number;
  page: number;
  pageCount: number;
}> {
  const db = await getDb();
  const conditions = [];
  if (filters.status && ["live", "upcoming", "completed", "pending", "canceled", "postponed"].includes(filters.status)) {
    conditions.push(eq(matches.status, filters.status));
  }
  if (filters.tournament) conditions.push(eq(tournaments.slug, filters.tournament));
  if (filters.team) {
    conditions.push(or(eq(teamA.slug, filters.team), eq(teamB.slug, filters.team)));
  }
  if (filters.from) conditions.push(gte(matches.startsAt, new Date(`${filters.from}T00:00:00.000Z`)));
  if (filters.to) conditions.push(lte(matches.startsAt, new Date(`${filters.to}T23:59:59.999Z`)));
  if (filters.search) {
    const q = `%${filters.search.slice(0, 60)}%`;
    conditions.push(
      or(ilike(teamA.name, q), ilike(teamB.name, q), ilike(tournaments.name, q), ilike(matches.stage, q)),
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(60, filters.pageSize ?? PAGE_SIZE);

  const orderBy =
    filters.sort === "date-asc"
      ? asc(matches.startsAt)
      : filters.sort === "date-desc"
        ? desc(matches.startsAt)
        : filters.status === "upcoming"
          ? asc(matches.startsAt)
          : desc(matches.startsAt);

  const [items, countRows] = await Promise.all([
    db
      .select(matchColumns())
      .from(matches)
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(matches)
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getMatchesBetween(from: Date, to: Date): Promise<MatchListItem[]> {
  const db = await getDb();
  return db
    .select(matchColumns())
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(and(gte(matches.startsAt, from), lte(matches.startsAt, to)))
    .orderBy(asc(matches.startsAt))
    .limit(400);
}

export async function getMatchBySlug(slug: string) {
  const db = await getDb();
  const rows = await db
    .select({
      ...matchColumns(),
      tournamentId: matches.tournamentId,
      teamAId: matches.teamAId,
      teamBId: matches.teamBId,
      teamACountry: teamA.country,
      teamBCountry: teamB.country,
      tournamentOrganizer: tournaments.organizer,
      tournamentTier: tournaments.tier,
      tournamentPrize: tournaments.prizePoolUsd,
      tournamentStart: tournaments.startDate,
      tournamentEnd: tournaments.endDate,
    })
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(eq(matches.slug, slug))
    .limit(1);
  const match = rows[0];
  if (!match) return null;

  const [maps, stats] = await Promise.all([
    db.select().from(matchMaps).where(eq(matchMaps.matchId, match.id)).orderBy(asc(matchMaps.mapNumber)),
    db
      .select({
        id: playerMatchStats.id,
        mapId: playerMatchStats.mapId,
        playerId: playerMatchStats.playerId,
        teamId: playerMatchStats.teamId,
        nickname: players.nickname,
        playerSlug: players.slug,
        avatarUrl: players.avatarUrl,
        countryCode: players.countryCode,
        kills: playerMatchStats.kills,
        deaths: playerMatchStats.deaths,
        assists: playerMatchStats.assists,
        headshots: playerMatchStats.headshots,
        hsPercent: playerMatchStats.hsPercent,
        adr: playerMatchStats.adr,
        rating2: playerMatchStats.rating2,
        kast: playerMatchStats.kast,
        rounds: playerMatchStats.rounds,
        firstKills: playerMatchStats.firstKills,
      })
      .from(playerMatchStats)
      .innerJoin(players, eq(players.id, playerMatchStats.playerId))
      .where(eq(playerMatchStats.matchId, match.id))
      .orderBy(desc(playerMatchStats.rating2), desc(playerMatchStats.kills)),
  ]);
  return { ...match, maps, stats };
}

export async function getFeaturedTournaments(limit = 4) {
  const db = await getDb();
  return db
    .select()
    .from(tournaments)
    .where(inArray(tournaments.status, ["ongoing", "upcoming"]))
    .orderBy(asc(tournaments.startDate))
    .limit(limit);
}

/** Tournaments whose date range overlaps [from, to] (ISO date strings). */
export async function getTournamentsInRange(from: string, to: string) {
  const db = await getDb();
  return db
    .select()
    .from(tournaments)
    .where(
      and(
        isNotNull(tournaments.startDate),
        lte(tournaments.startDate, to),
        or(gte(tournaments.endDate, from), gte(tournaments.startDate, from)),
      ),
    )
    .orderBy(asc(tournaments.startDate))
    .limit(80);
}

export type TournamentFilters = {
  status?: string;
  year?: string;
  tier?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};

export async function getTournamentYears(): Promise<number[]> {
  const db = await getDb();
  const rows = await db
    .selectDistinct({
      year: sql<number>`extract(year from coalesce(${tournaments.startDate}, ${tournaments.endDate}))::int`,
    })
    .from(tournaments)
    .orderBy(desc(sql`extract(year from coalesce(${tournaments.startDate}, ${tournaments.endDate}))`));
  return rows.map((row) => Number(row.year)).filter((year) => Number.isFinite(year));
}

export async function getTournamentOptions() {
  const db = await getDb();
  return db
    .select({ slug: tournaments.slug, name: tournaments.name })
    .from(tournaments)
    .orderBy(
      sql`case when ${tournaments.status} = 'ongoing' then 0 when ${tournaments.status} = 'upcoming' then 1 else 2 end`,
      desc(tournaments.startDate),
    )
    .limit(100);
}

export async function getTournaments(filters: TournamentFilters = {}) {
  const db = await getDb();
  const conditions = [];
  if (filters.status && ["upcoming", "ongoing", "completed"].includes(filters.status)) {
    conditions.push(eq(tournaments.status, filters.status));
  }
  if (filters.year) {
    conditions.push(
      sql`extract(year from coalesce(${tournaments.startDate}, ${tournaments.endDate})) = ${Number(filters.year)}`,
    );
  }
  if (filters.tier) conditions.push(eq(tournaments.tier, filters.tier));
  if (filters.search) conditions.push(ilike(tournaments.name, `%${filters.search.slice(0, 60)}%`));
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(48, filters.pageSize ?? 24);
  const [items, countRows] = await Promise.all([
    db
      .select()
      .from(tournaments)
      .where(where)
      .orderBy(
        sql`case when ${tournaments.status} = 'ongoing' then 0 when ${tournaments.status} = 'upcoming' then 1 else 2 end`,
        desc(tournaments.startDate),
      )
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)::int` }).from(tournaments).where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getTournamentBySlug(slug: string) {
  const db = await getDb();
  const rows = await db.select().from(tournaments).where(eq(tournaments.slug, slug)).limit(1);
  if (!rows[0]) return null;
  const tournament = rows[0];
  const [participants, tournamentMatches] = await Promise.all([
    db
      .select({
        teamId: teams.id,
        name: teams.name,
        slug: teams.slug,
        logoUrl: teams.logoUrl,
        countryCode: teams.countryCode,
        worldRank: teams.worldRank,
        placement: tournamentTeams.placement,
        prizeUsd: tournamentTeams.prizeUsd,
      })
      .from(tournamentTeams)
      .innerJoin(teams, eq(teams.id, tournamentTeams.teamId))
      .where(eq(tournamentTeams.tournamentId, tournament.id))
      .orderBy(asc(teams.worldRank))
      .limit(64),
    db
      .select(matchColumns())
      .from(matches)
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(eq(matches.tournamentId, tournament.id))
      .orderBy(desc(matches.startsAt))
      .limit(80),
  ]);
  return { ...tournament, participants, matches: tournamentMatches };
}

export type TeamFilters = { search?: string; region?: string; page?: number; pageSize?: number };

export async function getTeams(filters: TeamFilters = {}) {
  const db = await getDb();
  const conditions = [];
  if (filters.search) {
    const q = `%${filters.search.slice(0, 60)}%`;
    conditions.push(or(ilike(teams.name, q), ilike(teams.tag, q)));
  }
  if (filters.region) conditions.push(eq(teams.region, filters.region));
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(60, filters.pageSize ?? 30);
  const [items, countRows] = await Promise.all([
    db
      .select({
        id: teams.id,
        name: teams.name,
        slug: teams.slug,
        tag: teams.tag,
        country: teams.country,
        countryCode: teams.countryCode,
        region: teams.region,
        logoUrl: teams.logoUrl,
        worldRank: teams.worldRank,
        rankingPoints: teams.rankingPoints,
        coach: teams.coach,
      })
      .from(teams)
      .where(where)
      .orderBy(sql`${teams.worldRank} asc nulls last`, asc(teams.name))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)::int` }).from(teams).where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getTeamRegions(): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .selectDistinct({ region: teams.region })
    .from(teams)
    .where(isNotNull(teams.region))
    .orderBy(asc(teams.region));
  return rows.map((row) => row.region).filter((value): value is string => Boolean(value));
}

export async function getTeamBySlug(slug: string) {
  const db = await getDb();
  const rows = await db.select().from(teams).where(eq(teams.slug, slug)).limit(1);
  if (!rows[0]) return null;
  const team = rows[0];
  const [roster, teamMatches, ranking, tournamentRows, recentForm] = await Promise.all([
    db
      .select({
        playerId: players.id,
        nickname: players.nickname,
        slug: players.slug,
        fullName: players.fullName,
        country: players.country,
        countryCode: players.countryCode,
        avatarUrl: players.avatarUrl,
        role: players.role,
        birthDate: players.birthDate,
      })
      .from(teamRosters)
      .innerJoin(players, eq(players.id, teamRosters.playerId))
      .where(and(eq(teamRosters.teamId, team.id), eq(teamRosters.isActive, true)))
      .orderBy(asc(players.nickname)),
    db
      .select(matchColumns())
      .from(matches)
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(or(eq(matches.teamAId, team.id), eq(matches.teamBId, team.id)))
      .orderBy(desc(matches.startsAt))
      .limit(20),
    db
      .select()
      .from(rankings)
      .where(eq(rankings.teamId, team.id))
      .orderBy(desc(rankings.rankingDate))
      .limit(1),
    db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        slug: tournaments.slug,
        tier: tournaments.tier,
        status: tournaments.status,
        startDate: tournaments.startDate,
        endDate: tournaments.endDate,
        prizePoolUsd: tournaments.prizePoolUsd,
        logoUrl: tournaments.logoUrl,
        placement: tournamentTeams.placement,
        prizeUsd: tournamentTeams.prizeUsd,
      })
      .from(tournamentTeams)
      .innerJoin(tournaments, eq(tournaments.id, tournamentTeams.tournamentId))
      .where(eq(tournamentTeams.teamId, team.id))
      .orderBy(desc(tournaments.endDate))
      .limit(12),
    Promise.resolve([]),
  ]);
  return { ...team, roster, matches: teamMatches, ranking: ranking[0] ?? null, tournaments: tournamentRows, recentForm };
}

export async function getTeamOptions() {
  const db = await getDb();
  return db
    .select({ slug: teams.slug, name: teams.name, logoUrl: teams.logoUrl })
    .from(teams)
    .where(isNotNull(teams.worldRank))
    .orderBy(asc(teams.worldRank))
    .limit(80);
}

export async function getTeamMatchOptions(slug: string) {
  return (await getMatches({ team: slug, pageSize: 8 })).items;
}

export type PlayerFilters = { search?: string; country?: string; role?: string; page?: number; pageSize?: number };

export async function getPlayers(filters: PlayerFilters = {}) {
  const db = await getDb();
  const conditions = [];
  if (filters.search) {
    const q = `%${filters.search.slice(0, 60)}%`;
    conditions.push(
      or(
        ilike(players.nickname, q),
        ilike(players.fullName, q),
        ilike(teams.name, q),
        ilike(teams.tag, q),
      ),
    );
  }
  if (filters.country) conditions.push(eq(players.countryCode, filters.country.toUpperCase()));
  if (filters.role) conditions.push(ilike(players.role, `%${filters.role}%`));
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(60, filters.pageSize ?? 30);

  // Real statistics only exist when a stats provider has been configured.
  // Missing rows stay null/undefined and are rendered as unavailable in the UI.
  const aggregates = db
    .select({
      playerId: playerMatchStats.playerId,
      maps: sql<number>`count(distinct coalesce(${playerMatchStats.mapId}::text, ${playerMatchStats.id}::text))::int`.as("maps"),
      kills: sql<number>`coalesce(sum(${playerMatchStats.kills}), 0)::int`.as("kills"),
      deaths: sql<number>`coalesce(sum(${playerMatchStats.deaths}), 0)::int`.as("deaths"),
      assists: sql<number>`coalesce(sum(${playerMatchStats.assists}), 0)::int`.as("assists"),
      avgRating: sql<number | null>`avg(${playerMatchStats.rating2})::float`.as("avg_rating"),
      avgHs: sql<number | null>`avg(${playerMatchStats.hsPercent})::float`.as("avg_hs"),
    })
    .from(playerMatchStats)
    .groupBy(playerMatchStats.playerId)
    .as("player_aggregates");

  const [items, countRows] = await Promise.all([
    db
      .select({
        id: players.id,
        nickname: players.nickname,
        slug: players.slug,
        fullName: players.fullName,
        country: players.country,
        countryCode: players.countryCode,
        avatarUrl: players.avatarUrl,
        role: players.role,
        teamName: teams.name,
        teamSlug: teams.slug,
        teamLogo: teams.logoUrl,
        teamRank: teams.worldRank,
        maps: sql<number>`coalesce(${aggregates.maps}, 0)::int`,
        kills: sql<number>`coalesce(${aggregates.kills}, 0)::int`,
        deaths: sql<number>`coalesce(${aggregates.deaths}, 0)::int`,
        assists: sql<number>`coalesce(${aggregates.assists}, 0)::int`,
        avgRating: aggregates.avgRating,
        avgHs: aggregates.avgHs,
      })
      .from(players)
      .leftJoin(teams, eq(teams.id, players.teamId))
      .leftJoin(aggregates, eq(aggregates.playerId, players.id))
      .where(where)
      .orderBy(sql`${teams.worldRank} asc nulls last`, asc(players.nickname))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)::int` }).from(players).leftJoin(teams, eq(teams.id, players.teamId)).where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getPlayerBySlug(slug: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: players.id,
      slug: players.slug,
      nickname: players.nickname,
      fullName: players.fullName,
      country: players.country,
      countryCode: players.countryCode,
      avatarUrl: players.avatarUrl,
      role: players.role,
      birthDate: players.birthDate,
      bio: players.bio,
      sourceUrl: players.sourceUrl,
      sourceName: players.sourceName,
      lastSyncedAt: players.lastSyncedAt,
      teamId: players.teamId,
      teamName: teams.name,
      teamSlug: teams.slug,
      teamLogo: teams.logoUrl,
      teamRank: teams.worldRank,
    })
    .from(players)
    .leftJoin(teams, eq(teams.id, players.teamId))
    .where(eq(players.slug, slug))
    .limit(1);
  const player = rows[0];
  if (!player) return null;

  const [career, stats, aggregates, recent] = await Promise.all([
    db
      .select({
        teamId: teams.id,
        teamName: teams.name,
        teamSlug: teams.slug,
        teamLogo: teams.logoUrl,
        role: teamRosters.role,
        joinedAt: teamRosters.joinedAt,
        leftAt: teamRosters.leftAt,
        isActive: teamRosters.isActive,
      })
      .from(teamRosters)
      .innerJoin(teams, eq(teams.id, teamRosters.teamId))
      .where(eq(teamRosters.playerId, player.id))
      .orderBy(desc(teamRosters.isActive), desc(teamRosters.joinedAt)),
    db
      .select({
        matchId: playerMatchStats.matchId,
        matchSlug: matches.slug,
        kickoff: matches.startsAt,
        opponentName: sql<string>`case when ${matches.teamAId} = ${playerMatchStats.teamId} then ${teamB.name} else ${teamA.name} end`,
        opponentSlug: sql<string>`case when ${matches.teamAId} = ${playerMatchStats.teamId} then ${teamB.slug} else ${teamA.slug} end`,
        tournamentName: tournaments.name,
        kills: playerMatchStats.kills,
        deaths: playerMatchStats.deaths,
        assists: playerMatchStats.assists,
        adr: playerMatchStats.adr,
        rating2: playerMatchStats.rating2,
        hsPercent: playerMatchStats.hsPercent,
        mapName: matchMaps.name,
      })
      .from(playerMatchStats)
      .innerJoin(matches, eq(matches.id, playerMatchStats.matchId))
      .innerJoin(teamA, eq(teamA.id, matches.teamAId))
      .innerJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .leftJoin(matchMaps, eq(matchMaps.id, playerMatchStats.mapId))
      .where(eq(playerMatchStats.playerId, player.id))
      .orderBy(desc(matches.startsAt))
      .limit(20),
    db
      .select({
        matches: sql<number>`count(distinct ${playerMatchStats.matchId})::int`,
        maps: sql<number>`count(distinct coalesce(${playerMatchStats.mapId}::text, ${playerMatchStats.id}::text))::int`,
        kills: sql<number>`sum(${playerMatchStats.kills})::int`,
        deaths: sql<number>`sum(${playerMatchStats.deaths})::int`,
        assists: sql<number>`sum(${playerMatchStats.assists})::int`,
        avgAdr: sql<number>`avg(${playerMatchStats.adr})::float`,
        avgRating: sql<number>`avg(${playerMatchStats.rating2})::float`,
        avgHs: sql<number>`avg(${playerMatchStats.hsPercent})::float`,
      })
      .from(playerMatchStats)
      .where(eq(playerMatchStats.playerId, player.id)),
    Promise.resolve([]),
  ]);
  const agg = aggregates[0] ?? { matches: 0, maps: 0, kills: 0, deaths: 0, assists: 0, avgAdr: null, avgRating: null, avgHs: null };
  return { ...player, career, stats, aggregate: agg, recent };
}

export async function getRankingDates(): Promise<string[]> {
  const db = await getDb();
  const rows = await db
    .selectDistinct({ date: rankings.rankingDate })
    .from(rankings)
    .orderBy(desc(rankings.rankingDate))
    .limit(12);
  return rows.map((r) => r.date);
}

export async function getRankings(
  filters: {
    region?: string;
    search?: string;
    date?: string;
    sort?: "rank-asc" | "points-desc" | "change-desc";
    page?: number;
    pageSize?: number;
  } = {},
) {
  const db = await getDb();
  const date = filters.date ?? (await getRankingDates())[0];
  if (!date) return { items: [], total: 0, page: 1, pageCount: 1, date: null, source: null };
  const conditions = [eq(rankings.rankingDate, date)];
  if (filters.region && filters.region !== "all") conditions.push(eq(rankings.region, filters.region));
  if (filters.search) conditions.push(ilike(teams.name, `%${filters.search.slice(0, 60)}%`));
  const where = and(...conditions);
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, filters.pageSize ?? 50);
  const orderBy =
    filters.sort === "points-desc"
      ? [sql`${rankings.points} desc nulls last`, asc(rankings.rank)]
      : filters.sort === "change-desc"
        ? [sql`${rankings.change} desc nulls last`, asc(rankings.rank)]
        : [asc(rankings.rank)];
  const [items, countRows] = await Promise.all([
    db
      .select({
        rank: rankings.rank,
        points: rankings.points,
        previousRank: rankings.previousRank,
        change: rankings.change,
        region: rankings.region,
        source: rankings.source,
        rankingDate: rankings.rankingDate,
        teamId: teams.id,
        teamName: teams.name,
        teamSlug: teams.slug,
        teamLogo: teams.logoUrl,
        countryCode: teams.countryCode,
      })
      .from(rankings)
      .innerJoin(teams, eq(teams.id, rankings.teamId))
      .where(where)
      .orderBy(...orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(rankings)
      .innerJoin(teams, eq(teams.id, rankings.teamId))
      .where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    date,
    source: items[0]?.source ?? "Valve Regional Standings",
  };
}

export async function getRankingPreview(limit = 5) {
  const date = (await getRankingDates())[0];
  if (!date) return [];
  const db = await getDb();
  return db
    .select({
      rank: rankings.rank,
      points: rankings.points,
      teamName: teams.name,
      teamSlug: teams.slug,
      teamLogo: teams.logoUrl,
      countryCode: teams.countryCode,
      change: rankings.change,
    })
    .from(rankings)
    .innerJoin(teams, eq(teams.id, rankings.teamId))
    .where(eq(rankings.rankingDate, date))
    .orderBy(asc(rankings.rank))
    .limit(limit);
}

export async function getNews(
  filters: {
    category?: string;
    categories?: string[];
    search?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  const db = await getDb();
  const conditions = [];
  if (filters.categories?.length) {
    conditions.push(inArray(newsArticles.category, filters.categories));
  } else if (filters.category && filters.category !== "latest") {
    conditions.push(eq(newsArticles.category, filters.category));
  }
  if (filters.search) {
    const q = `%${filters.search.slice(0, 80)}%`;
    conditions.push(
      or(
        ilike(newsArticles.title, q),
        ilike(newsArticles.excerpt, q),
        ilike(newsArticles.source, q),
      ),
    );
  }
  const where = conditions.length ? and(...conditions) : undefined;
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(40, filters.pageSize ?? 18);
  const [items, countRows] = await Promise.all([
    db
      .select()
      .from(newsArticles)
      .where(where)
      .orderBy(desc(newsArticles.publishedAt))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ count: sql<number>`count(*)::int` }).from(newsArticles).where(where),
  ]);
  const total = Number(countRows[0]?.count ?? 0);
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getNewsBySlug(slug: string) {
  const db = await getDb();
  const rows = await db.select().from(newsArticles).where(eq(newsArticles.slug, slug)).limit(1);
  if (!rows[0]) return null;
  const article = rows[0];
  const [related, relatedTeams, relatedPlayers] = await Promise.all([
    db
      .select({ title: newsArticles.title, slug: newsArticles.slug, imageUrl: newsArticles.imageUrl, publishedAt: newsArticles.publishedAt, source: newsArticles.source })
      .from(newsArticles)
      .where(and(eq(newsArticles.category, article.category), ne(newsArticles.id, article.id)))
      .orderBy(desc(newsArticles.publishedAt))
      .limit(3),
    article.relatedTeamIds?.length
      ? db
          .select({ id: teams.id, name: teams.name, slug: teams.slug, logoUrl: teams.logoUrl })
          .from(teams)
          .where(inArray(teams.id, article.relatedTeamIds))
          .limit(8)
      : Promise.resolve([]),
    article.relatedPlayerIds?.length
      ? db
          .select({ id: players.id, nickname: players.nickname, slug: players.slug, avatarUrl: players.avatarUrl })
          .from(players)
          .where(inArray(players.id, article.relatedPlayerIds))
          .limit(8)
      : Promise.resolve([]),
  ]);
  return { ...article, related, relatedTeams, relatedPlayers };
}

export async function getLatestNews(limit = 6) {
  const db = await getDb();
  return db.select().from(newsArticles).orderBy(desc(newsArticles.publishedAt)).limit(limit);
}

export async function getNewsStats() {
  const db = await getDb();
  const [counts, timestamps] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        sources: sql<number>`count(distinct ${newsArticles.source})::int`,
      })
      .from(newsArticles),
    db
      .select({
        lastPublishedAt: sql<Date | null>`max(${newsArticles.publishedAt})`,
        lastFetchedAt: sql<Date | null>`max(${newsArticles.fetchedAt})`,
      })
      .from(newsArticles),
  ]);
  return {
    total: Number(counts[0]?.total ?? 0),
    sources: Number(counts[0]?.sources ?? 0),
    lastPublishedAt: timestamps[0]?.lastPublishedAt ?? null,
    lastFetchedAt: timestamps[0]?.lastFetchedAt ?? null,
  };
}

export async function getDatabaseStats() {
  const db = await getDb();
  const [teamCount, playerCount, matchCount, tournamentCount, newsCount, lastSync, liveCount] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(teams),
    db.select({ count: sql<number>`count(*)::int` }).from(players),
    db.select({ count: sql<number>`count(*)::int` }).from(matches),
    db.select({ count: sql<number>`count(*)::int` }).from(tournaments),
    db.select({ count: sql<number>`count(*)::int` }).from(newsArticles),
    db.select({ value: sql<Date | null>`max(${teams.lastSyncedAt})` }).from(teams),
    db.select({ count: sql<number>`count(*)::int` }).from(matches).where(eq(matches.status, "live")),
  ]);
  return {
    teams: Number(teamCount[0]?.count ?? 0),
    players: Number(playerCount[0]?.count ?? 0),
    matches: Number(matchCount[0]?.count ?? 0),
    tournaments: Number(tournamentCount[0]?.count ?? 0),
    news: Number(newsCount[0]?.count ?? 0),
    live: Number(liveCount[0]?.count ?? 0),
    lastSync: lastSync[0]?.value ?? null,
  };
}

export async function getHomeData() {
  const [live, upcoming, recent, featured, latestNews, rankingsPreview, stats] = await Promise.all([
    getLiveMatches(),
    getUpcomingMatches(8),
    getRecentMatches(6),
    getFeaturedTournaments(4),
    getLatestNews(5),
    getRankingPreview(5),
    getDatabaseStats(),
  ]);
  return { live, upcoming, recent, featured, latestNews, rankingsPreview, stats };
}

export async function globalSearch(query: string, limit = 5) {
  const q = query.trim().slice(0, 60);
  if (q.length < 2) {
    return { teams: [], players: [], tournaments: [], matches: [], news: [] };
  }
  const db = await getDb();
  const like = `%${q}%`;
  const [teamRows, playerRows, tournamentRows, matchRows, newsRows] = await Promise.all([
    db
      .select({ name: teams.name, slug: teams.slug, logoUrl: teams.logoUrl, worldRank: teams.worldRank, countryCode: teams.countryCode })
      .from(teams)
      .where(or(ilike(teams.name, like), ilike(teams.tag, like)))
      .orderBy(sql`${teams.worldRank} asc nulls last`)
      .limit(limit),
    db
      .select({
        nickname: players.nickname,
        fullName: players.fullName,
        slug: players.slug,
        avatarUrl: players.avatarUrl,
        teamName: teams.name,
        teamSlug: teams.slug,
        teamLogo: teams.logoUrl,
        countryCode: players.countryCode,
      })
      .from(players)
      .leftJoin(teams, eq(teams.id, players.teamId))
      .where(
        or(
          ilike(players.nickname, like),
          ilike(players.fullName, like),
          ilike(teams.name, like),
          ilike(teams.tag, like),
        ),
      )
      .orderBy(sql`${teams.worldRank} asc nulls last`, asc(players.nickname))
      .limit(limit),
    db
      .select({ name: tournaments.name, slug: tournaments.slug, logoUrl: tournaments.logoUrl, status: tournaments.status, startDate: tournaments.startDate })
      .from(tournaments)
      .where(ilike(tournaments.name, like))
      .limit(limit),
    db
      .select(matchColumns())
      .from(matches)
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(
        or(
          ilike(teamA.name, like),
          ilike(teamB.name, like),
          ilike(teamA.tag, like),
          ilike(teamB.tag, like),
          ilike(tournaments.name, like),
        ),
      )
      .orderBy(desc(matches.startsAt))
      .limit(limit),
    db
      .select({
        title: newsArticles.title,
        slug: newsArticles.slug,
        source: newsArticles.source,
        publishedAt: newsArticles.publishedAt,
        imageUrl: newsArticles.imageUrl,
      })
      .from(newsArticles)
      .where(or(ilike(newsArticles.title, like), ilike(newsArticles.excerpt, like), ilike(newsArticles.source, like)))
      .orderBy(desc(newsArticles.publishedAt))
      .limit(limit),
  ]);
  return { teams: teamRows, players: playerRows, tournaments: tournamentRows, matches: matchRows, news: newsRows };
}

// â”€â”€ Favorites â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export async function getFavorites(userId: string) {
  const db = await getDb();
  const [teamRows, playerRows, tournamentRows, matchRows] = await Promise.all([
    db
      .select({
        id: teams.id,
        name: teams.name,
        slug: teams.slug,
        logoUrl: teams.logoUrl,
        worldRank: teams.worldRank,
        countryCode: teams.countryCode,
        region: teams.region,
      })
      .from(favoriteTeams)
      .innerJoin(teams, eq(teams.id, favoriteTeams.teamId))
      .where(eq(favoriteTeams.userId, userId))
      .orderBy(asc(teams.name)),
    db
      .select({
        id: players.id,
        nickname: players.nickname,
        fullName: players.fullName,
        slug: players.slug,
        avatarUrl: players.avatarUrl,
        countryCode: players.countryCode,
        teamName: teams.name,
        teamSlug: teams.slug,
        teamLogo: teams.logoUrl,
      })
      .from(favoritePlayers)
      .innerJoin(players, eq(players.id, favoritePlayers.playerId))
      .leftJoin(teams, eq(teams.id, players.teamId))
      .where(eq(favoritePlayers.userId, userId))
      .orderBy(asc(players.nickname)),
    db
      .select({
        id: tournaments.id,
        name: tournaments.name,
        slug: tournaments.slug,
        logoUrl: tournaments.logoUrl,
        status: tournaments.status,
        startDate: tournaments.startDate,
        endDate: tournaments.endDate,
        prizePoolUsd: tournaments.prizePoolUsd,
      })
      .from(favoriteTournaments)
      .innerJoin(tournaments, eq(tournaments.id, favoriteTournaments.tournamentId))
      .where(eq(favoriteTournaments.userId, userId))
      .orderBy(asc(tournaments.startDate)),
    db
      .select(matchColumns())
      .from(favoriteMatches)
      .innerJoin(matches, eq(matches.id, favoriteMatches.matchId))
      .leftJoin(teamA, eq(teamA.id, matches.teamAId))
      .leftJoin(teamB, eq(teamB.id, matches.teamBId))
      .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
      .where(eq(favoriteMatches.userId, userId))
      .orderBy(asc(matches.startsAt)),
  ]);
  return { teams: teamRows, players: playerRows, tournaments: tournamentRows, matches: matchRows };
}

export async function getFavoriteIds(userId: string) {
  const db = await getDb();
  const [teamRows, playerRows, tournamentRows, matchRows] = await Promise.all([
    db.select({ id: favoriteTeams.teamId }).from(favoriteTeams).where(eq(favoriteTeams.userId, userId)),
    db.select({ id: favoritePlayers.playerId }).from(favoritePlayers).where(eq(favoritePlayers.userId, userId)),
    db.select({ id: favoriteTournaments.tournamentId }).from(favoriteTournaments).where(eq(favoriteTournaments.userId, userId)),
    db.select({ id: favoriteMatches.matchId }).from(favoriteMatches).where(eq(favoriteMatches.userId, userId)),
  ]);
  return {
    teams: new Set(teamRows.map((r) => r.id)),
    players: new Set(playerRows.map((r) => r.id)),
    tournaments: new Set(tournamentRows.map((r) => r.id)),
    matches: new Set(matchRows.map((r) => r.id)),
  };
}

export async function getUserFavoriteTeams(userId: string) {
  const db = await getDb();
  return db
    .select({
      teamId: favoriteTeams.teamId,
      name: teams.name,
      slug: teams.slug,
      logoUrl: teams.logoUrl,
    })
    .from(favoriteTeams)
    .innerJoin(teams, eq(teams.id, favoriteTeams.teamId))
    .where(eq(favoriteTeams.userId, userId));
}

export async function getNotificationPreferences(userId: string) {
  const db = await getDb();
  const rows = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  if (rows[0]) return rows[0];
  const inserted = await db.insert(notificationPreferences).values({ userId }).returning();
  return inserted[0];
}

export async function getNotifications(userId: string, limit = 20) {
  const db = await getDb();
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const db = await getDb();
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
  return Number(rows[0]?.count ?? 0);
}

export async function getAdminStats() {
  const db = await getDb();
  const [result] = await db
    .select({
      teams: sql<number>`(select count(*) from teams)::int`,
      players: sql<number>`(select count(*) from players)::int`,
      matches: sql<number>`(select count(*) from matches)::int`,
      tournaments: sql<number>`(select count(*) from tournaments)::int`,
      news: sql<number>`(select count(*) from news_articles)::int`,
      users: sql<number>`(select count(*) from users)::int`,
      favorites: sql<number>`(select count(*) from favorite_teams)::int`,
    })
    .from(users)
    .limit(1);
  const logs = await db.select().from(syncLogs).orderBy(desc(syncLogs.startedAt)).limit(10);
  return { counts: result ?? { teams: 0, players: 0, matches: 0, tournaments: 0, news: 0, users: 0, favorites: 0 }, logs };
}

