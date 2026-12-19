import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pandascore } from "@/lib/providers/pandascore";

export async function GET() {
  try {
    const db = await getDb();
    const result = await db.execute(sql`select 1 as ok`);
    // postgres-js returns rows directly; PGlite and some wrappers expose `rows`.
    const rows = Array.isArray(result)
      ? result
      : ((result as unknown as { rows?: unknown[] }).rows ?? []);
    return NextResponse.json({
      status: rows.length ? "ok" : "degraded",
      database: "connected",
      provider: {
        pandascore: pandascore.isConfigured() ? "configured" : "not-configured",
        liveScores: pandascore.isConfigured(),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
        message: process.env.NODE_ENV === "production" ? "Database unavailable" : (error as Error).message,
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
