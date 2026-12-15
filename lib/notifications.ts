import { and, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { getDb } from "@/lib/db";
import {
  favoriteMatches,
  favoriteTeams,
  matches,
  notificationPreferences,
  notifications,
  teams,
  tournaments,
} from "@/lib/db/schema";

const teamA = alias(teams, "notif_team_a");
const teamB = alias(teams, "notif_team_b");

/**
 * Fan-out notifications for a real match status change.
 *
 * Recipients are users who favourited the match itself or either team.
 * Preference flags are respected. Inserts are deduplicated per
 * (user, match, status) so repeated polling never spams the feed.
 */
export async function notifyMatchStatus(matchId: string): Promise<number> {
  const db = await getDb();
  const rows = await db
    .select({
      id: matches.id,
      slug: matches.slug,
      status: matches.status,
      startsAt: matches.startsAt,
      endedAt: matches.endedAt,
      scoreA: matches.scoreA,
      scoreB: matches.scoreB,
      stage: matches.stage,
      teamAId: matches.teamAId,
      teamBId: matches.teamBId,
      teamAName: teamA.name,
      teamBName: teamB.name,
      tournamentName: tournaments.name,
    })
    .from(matches)
    .leftJoin(teamA, eq(teamA.id, matches.teamAId))
    .leftJoin(teamB, eq(teamB.id, matches.teamBId))
    .leftJoin(tournaments, eq(tournaments.id, matches.tournamentId))
    .where(eq(matches.id, matchId))
    .limit(1);

  const match = rows[0];
  if (!match) return 0;
  if (!["live", "completed"].includes(match.status)) return 0;
  if (match.status === "completed") {
    const ended = match.endedAt ?? match.startsAt;
    if (Date.now() - new Date(ended).getTime() > 6 * 60 * 60 * 1000) return 0;
  }

  const teamIds = [match.teamAId, match.teamBId].filter(Boolean) as string[];
  if (teamIds.length === 0) return 0;

  const byTeam = await db
    .select({
      userId: favoriteTeams.userId,
      matchStart: notificationPreferences.matchStart,
      matchResults: notificationPreferences.matchResults,
    })
    .from(favoriteTeams)
    .leftJoin(notificationPreferences, eq(notificationPreferences.userId, favoriteTeams.userId))
    .where(inArray(favoriteTeams.teamId, teamIds));

  const byMatch = await db
    .select({
      userId: favoriteMatches.userId,
      matchStart: notificationPreferences.matchStart,
      matchResults: notificationPreferences.matchResults,
    })
    .from(favoriteMatches)
    .leftJoin(notificationPreferences, eq(notificationPreferences.userId, favoriteMatches.userId))
    .where(eq(favoriteMatches.matchId, matchId));

  const recipients = new Map<string, { matchStart: boolean | null; matchResults: boolean | null }>();
  for (const row of [...byTeam, ...byMatch]) {
    recipients.set(row.userId, {
      matchStart: row.matchStart,
      matchResults: row.matchResults,
    });
  }
  if (recipients.size === 0) return 0;

  const title =
    match.status === "live"
      ? `${match.teamAName ?? "Team A"} vs ${match.teamBName ?? "TBD"} is live`
      : `${match.teamAName ?? "Team A"} ${match.scoreA ?? "–"}–${match.scoreB ?? "–"} ${match.teamBName ?? "TBD"}`;
  const body = [match.tournamentName, match.stage].filter(Boolean).join(" · ") || null;

  let created = 0;
  for (const [userId, prefs] of recipients) {
    const wants =
      match.status === "live" ? (prefs.matchStart ?? true) : (prefs.matchResults ?? true);
    if (!wants) continue;
    const inserted = await db
      .insert(notifications)
      .values({
        userId,
        type: match.status === "live" ? "match_start" : "match_result",
        title,
        body,
        url: `/matches/${match.slug}`,
        dedupeKey: `match:${match.id}:${match.status}`,
      })
      .onConflictDoNothing({ target: [notifications.userId, notifications.dedupeKey] })
      .returning({ id: notifications.id });
    created += inserted.length;
  }
  return created;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const db = await getDb();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), sql`${notifications.readAt} is null`));
}

export async function markNotificationRead(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), eq(notifications.id, id)));
}
