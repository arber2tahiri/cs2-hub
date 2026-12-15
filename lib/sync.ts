import { and, eq } from "drizzle-orm";
import { getDb, type AppDb } from "@/lib/db";
import {
  matchMaps,
  matches,
  playerMatchStats,
  players,
  syncLogs,
  teams,
  tournaments,
} from "@/lib/db/schema";
import { pandascore } from "@/lib/providers/pandascore";
import { notifyMatchStatus } from "@/lib/notifications";
import type { ProviderMatch, ProviderPlayerStat, ProviderTeam } from "@/lib/providers/types";
import { slugify } from "@/lib/utils";

function tournamentStatus(match: ProviderMatch): "upcoming" | "ongoing" | "completed" {
  const end = match.tournament?.endDate ? new Date(match.tournament.endDate) : null;
  const start = match.tournament?.startDate ? new Date(match.tournament.startDate) : null;
  const now = new Date();
  if (end && end < now) return "completed";
  if (start && start <= now && (!end || end >= now)) return "ongoing";
  return "upcoming";
}

async function ensureTeam(db: AppDb, team: ProviderTeam | null): Promise<string | null> {
  if (!team) return null;
  const slug = slugify(team.name);
  const existing = await db.select().from(teams).where(eq(teams.slug, slug)).limit(1);
  if (existing[0]) {
    if (!existing[0].logoUrl && team.logoUrl) {
      await db
        .update(teams)
        .set({ logoUrl: team.logoUrl, updatedAt: new Date() })
        .where(eq(teams.id, existing[0].id));
    }
    return existing[0].id;
  }
  const inserted = await db
    .insert(teams)
    .values({
      slug,
      name: team.name,
      tag: team.acronym ?? null,
      countryCode: team.countryCode ?? null,
      logoUrl: team.logoUrl ?? null,
      provider: "pandascore",
      externalId: team.providerId,
      sourceName: "PandaScore",
      sourceUrl: null,
      lastSyncedAt: new Date(),
    })
    .returning({ id: teams.id });
  return inserted[0]?.id ?? null;
}

async function ensureTournament(db: AppDb, match: ProviderMatch): Promise<string | null> {
  const t = match.tournament;
  if (!t) return null;
  const slug = slugify(t.name);
  const existing = await db.select().from(tournaments).where(eq(tournaments.slug, slug)).limit(1);
  if (existing[0]) {
    await db
      .update(tournaments)
      .set({
        status: tournamentStatus(match),
        lastSyncedAt: new Date(),
        ...(existing[0].logoUrl ? {} : { logoUrl: t.logoUrl ?? null }),
      })
      .where(eq(tournaments.id, existing[0].id));
    return existing[0].id;
  }
  const inserted = await db
    .insert(tournaments)
    .values({
      slug,
      name: t.name,
      tier: t.tier ? t.tier.toUpperCase() : null,
      status: tournamentStatus(match),
      startDate: t.startDate?.slice(0, 10) ?? null,
      endDate: t.endDate?.slice(0, 10) ?? null,
      prizePoolUsd: t.prizePoolUsd ?? null,
      logoUrl: t.logoUrl ?? null,
      provider: "pandascore",
      externalId: t.providerId,
      sourceName: "PandaScore",
      lastSyncedAt: new Date(),
    })
    .returning({ id: tournaments.id });
  return inserted[0]?.id ?? null;
}

async function syncMaps(
  db: AppDb,
  matchId: string,
  provider: ProviderMatch,
  teamAId: string | null,
  teamBId: string | null,
) {
  if (!provider.maps || provider.maps.length === 0) return;
  const participantIds = new Map<string, string | null>([
    [provider.teamA?.providerId ?? "", teamAId],
    [provider.teamB?.providerId ?? "", teamBId],
  ]);

  for (const map of provider.maps) {
    const winnerId = map.winnerProviderId ? participantIds.get(map.winnerProviderId) ?? null : null;
    const values = {
      matchId,
      mapNumber: map.position,
      name: map.name,
      scoreA: map.scoreA,
      scoreB: map.scoreB,
      status: map.status,
      winnerId,
      externalId: map.providerId,
      updatedAt: new Date(),
    };
    const existing = await db
      .select({ id: matchMaps.id })
      .from(matchMaps)
      .where(and(eq(matchMaps.matchId, matchId), eq(matchMaps.mapNumber, map.position)))
      .limit(1);
    let mapId: string;
    if (existing[0]) {
      mapId = existing[0].id;
      await db.update(matchMaps).set(values).where(eq(matchMaps.id, mapId));
    } else {
      const inserted = await db.insert(matchMaps).values(values).returning({ id: matchMaps.id });
      mapId = inserted[0].id;
    }

    if (map.players.length) {
      await db.delete(playerMatchStats).where(
        and(eq(playerMatchStats.matchId, matchId), eq(playerMatchStats.mapId, mapId)),
      );
      await insertStats(db, matchId, mapId, map.players, participantIds);
    }
  }
}

async function insertStats(
  db: AppDb,
  matchId: string,
  mapId: string | null,
  stats: ProviderPlayerStat[],
  participantIds: Map<string, string | null>,
) {
  for (const stat of stats) {
    const slug = slugify(stat.nickname);
    let player = (await db.select({ id: players.id }).from(players).where(eq(players.slug, slug)).limit(1))[0];
    if (!player) {
      const inserted = await db
        .insert(players)
        .values({
          slug,
          nickname: stat.nickname,
          fullName: stat.fullName ?? null,
          countryCode: stat.countryCode ?? null,
          provider: "pandascore",
          externalId: stat.providerPlayerId,
          sourceName: "PandaScore",
          lastSyncedAt: new Date(),
        })
        .returning({ id: players.id });
      player = inserted[0];
    }
    if (!player) continue;
    const teamId = stat.teamProviderId ? participantIds.get(stat.teamProviderId) ?? null : null;
    const hsPercent =
      stat.kills && stat.headshots !== null ? (stat.headshots / Math.max(stat.kills, 1)) * 100 : null;
    await db.insert(playerMatchStats).values({
      matchId,
      mapId,
      playerId: player.id,
      teamId,
      kills: stat.kills,
      deaths: stat.deaths,
      assists: stat.assists,
      headshots: stat.headshots,
      hsPercent,
      adr: stat.adr,
      rating2: stat.rating,
      kast: stat.kast,
      rounds: stat.rounds,
      firstKills: stat.firstKills,
      firstDeaths: stat.firstDeaths,
      provider: "pandascore",
      source: "PandaScore",
    });
  }
}

export async function upsertProviderMatch(match: ProviderMatch): Promise<string | null> {
  const db = await getDb();
  const teamAId = await ensureTeam(db, match.teamA);
  const teamBId = await ensureTeam(db, match.teamB);
  const tournamentId = await ensureTournament(db, match);
  const winnerId =
    match.winnerProviderId === match.teamA?.providerId
      ? teamAId
      : match.winnerProviderId === match.teamB?.providerId
        ? teamBId
        : null;

  const baseSlug = `ps-${match.slug || match.providerId}`;
  const existing = await db
    .select({ id: matches.id, slug: matches.slug })
    .from(matches)
    .where(and(eq(matches.provider, "pandascore"), eq(matches.externalId, match.providerId)))
    .limit(1);

  const values = {
    slug: existing[0]?.slug ?? baseSlug,
    externalId: match.providerId,
    provider: "pandascore" as const,
    status: match.status,
    startsAt: new Date(match.startsAt),
    endedAt: match.endedAt ? new Date(match.endedAt) : null,
    format: match.format,
    teamAId,
    teamBId,
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    winnerId,
    tournamentId,
    stage: match.stage ?? null,
    streamUrl: match.streamUrl ?? null,
    sourceUrl: null,
    lastSyncedAt: new Date(),
    updatedAt: new Date(),
  };

  let matchId: string;
  if (existing[0]) {
    matchId = existing[0].id;
    await db.update(matches).set(values).where(eq(matches.id, matchId));
  } else {
    try {
      const inserted = await db.insert(matches).values(values).returning({ id: matches.id });
      matchId = inserted[0].id;
    } catch {
      // Slug collision with a Liquipedia fixture: append provider id.
      const inserted = await db
        .insert(matches)
        .values({ ...values, slug: `${baseSlug}-${match.providerId}` })
        .returning({ id: matches.id });
      matchId = inserted[0].id;
    }
  }

  if (match.maps?.length) {
    await syncMaps(db, matchId, match, teamAId, teamBId);
  }
  try {
    await notifyMatchStatus(matchId);
  } catch (error) {
    console.warn("[sync] notification fan-out failed", (error as Error).message);
  }
  return matchId;
}

type SyncResult = { ok: boolean; items: number; message?: string };

async function recordSync(
  provider: string,
  kind: string,
  status: "success" | "error",
  items: number,
  message?: string,
  startedAt = new Date(),
) {
  try {
    const db = await getDb();
    await db.insert(syncLogs).values({
      provider,
      kind,
      status,
      items,
      message,
      startedAt,
      finishedAt: new Date(),
    });
  } catch {
    // logging must never break ingestion
  }
}

async function runSync(kind: "live" | "upcoming" | "recent", fetchFn: () => Promise<ProviderMatch[]>): Promise<SyncResult> {
  const startedAt = new Date();
  if (!pandascore.isConfigured()) {
    return {
      ok: false,
      items: 0,
      message:
        "PandaScore is not configured. Add PANDASCORE_API_TOKEN to enable live data. No live values are invented.",
    };
  }
  try {
    const list = await fetchFn();
    let items = 0;
    for (const match of list) {
      const id = await upsertProviderMatch(match);
      if (id) items++;
    }
    await recordSync("pandascore", kind, "success", items, undefined, startedAt);
    return { ok: true, items };
  } catch (error) {
    const message = (error as Error).message;
    await recordSync("pandascore", kind, "error", 0, message, startedAt);
    return { ok: false, items: 0, message };
  }
}

let lastLiveSync = 0;
let liveSyncPromise: Promise<SyncResult> | null = null;

/** Throttled sync used by the live API. Prevents provider hammering. */
export async function syncLiveMatches(force = false): Promise<SyncResult> {
  if (!force && Date.now() - lastLiveSync < 12_000 && !liveSyncPromise) {
    return { ok: true, items: 0, message: "Throttled" };
  }
  if (liveSyncPromise) return liveSyncPromise;
  lastLiveSync = Date.now();
  liveSyncPromise = runSync("live", () => pandascore.fetchLiveMatches()).finally(() => {
    liveSyncPromise = null;
  });
  return liveSyncPromise;
}

export function syncUpcomingMatches(): Promise<SyncResult> {
  return runSync("upcoming", () => pandascore.fetchUpcomingMatches());
}

export function syncRecentMatches(): Promise<SyncResult> {
  return runSync("recent", () => pandascore.fetchRecentMatches());
}

const matchRefresh = new Map<string, number>();

/** Refresh a single match from the provider at most once every 12 seconds. */
export async function refreshLiveMatch(externalId: string): Promise<SyncResult> {
  if (!pandascore.isConfigured()) {
    return { ok: false, items: 0, message: "PandaScore not configured" };
  }
  const last = matchRefresh.get(externalId) ?? 0;
  if (Date.now() - last < 12_000) return { ok: true, items: 0, message: "Throttled" };
  matchRefresh.set(externalId, Date.now());
  try {
    const match = await pandascore.fetchMatch(externalId);
    if (!match) return { ok: false, items: 0, message: "Match not available from provider" };
    await upsertProviderMatch(match);
    return { ok: true, items: 1 };
  } catch (error) {
    return { ok: false, items: 0, message: (error as Error).message };
  }
}

