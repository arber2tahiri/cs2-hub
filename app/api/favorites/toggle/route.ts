import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import {
  favoriteMatches,
  favoritePlayers,
  favoriteTeams,
  favoriteTournaments,
} from "@/lib/db/schema";
import { isSameOrigin, jsonError } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  type: z.enum(["team", "player", "tournament", "match"]),
  id: z.string().uuid(),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin", 403);

  const user = await getCurrentUser();
  if (!user) return jsonError("Sign in to save favorites.", 401);

  const limit = await rateLimit(`favorites:${user.id}`, 60, 60_000);
  if (!limit.success) return jsonError("Too many requests. Try again shortly.", 429);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError("Invalid request.", 422);
  const { type, id } = parsed.data;
  const db = await getDb();

  try {
    if (type === "team") {
      const existing = await db
        .select({ teamId: favoriteTeams.teamId })
        .from(favoriteTeams)
        .where(and(eq(favoriteTeams.userId, user.id), eq(favoriteTeams.teamId, id)))
        .limit(1);
      if (existing.length) {
        await db
          .delete(favoriteTeams)
          .where(and(eq(favoriteTeams.userId, user.id), eq(favoriteTeams.teamId, id)));
        return NextResponse.json({ favorited: false });
      }
      await db.insert(favoriteTeams).values({ userId: user.id, teamId: id });
      return NextResponse.json({ favorited: true });
    }

    if (type === "player") {
      const existing = await db
        .select({ playerId: favoritePlayers.playerId })
        .from(favoritePlayers)
        .where(and(eq(favoritePlayers.userId, user.id), eq(favoritePlayers.playerId, id)))
        .limit(1);
      if (existing.length) {
        await db
          .delete(favoritePlayers)
          .where(and(eq(favoritePlayers.userId, user.id), eq(favoritePlayers.playerId, id)));
        return NextResponse.json({ favorited: false });
      }
      await db.insert(favoritePlayers).values({ userId: user.id, playerId: id });
      return NextResponse.json({ favorited: true });
    }

    if (type === "tournament") {
      const existing = await db
        .select({ tournamentId: favoriteTournaments.tournamentId })
        .from(favoriteTournaments)
        .where(and(eq(favoriteTournaments.userId, user.id), eq(favoriteTournaments.tournamentId, id)))
        .limit(1);
      if (existing.length) {
        await db
          .delete(favoriteTournaments)
          .where(and(eq(favoriteTournaments.userId, user.id), eq(favoriteTournaments.tournamentId, id)));
        return NextResponse.json({ favorited: false });
      }
      await db.insert(favoriteTournaments).values({ userId: user.id, tournamentId: id });
      return NextResponse.json({ favorited: true });
    }

    const existing = await db
      .select({ matchId: favoriteMatches.matchId })
      .from(favoriteMatches)
      .where(and(eq(favoriteMatches.userId, user.id), eq(favoriteMatches.matchId, id)))
      .limit(1);
    if (existing.length) {
      await db
        .delete(favoriteMatches)
        .where(and(eq(favoriteMatches.userId, user.id), eq(favoriteMatches.matchId, id)));
      return NextResponse.json({ favorited: false });
    }
    await db.insert(favoriteMatches).values({ userId: user.id, matchId: id });
    return NextResponse.json({ favorited: true });
  } catch {
    return jsonError("This item is no longer available.", 409);
  }
}
