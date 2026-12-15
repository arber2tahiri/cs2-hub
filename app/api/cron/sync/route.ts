import { NextResponse } from "next/server";
import { authorizeCron, jsonError } from "@/lib/http";
import { syncLiveMatches, syncRecentMatches, syncUpcomingMatches } from "@/lib/sync";

/**
 * Scheduled ingestion endpoint for cron providers (Vercel Cron, GitHub Actions,
 * cron-job.org, ...). Protect it with CRON_SECRET:
 *
 *   curl -X POST https://your-app/api/cron/sync \
 *        -H "Authorization: Bearer $CRON_SECRET"
 */
export async function POST(request: Request) {
  if (!authorizeCron(request)) return jsonError("Unauthorized", 401);
  const [live, upcoming, recent] = await Promise.all([
    syncLiveMatches(true),
    syncUpcomingMatches(),
    syncRecentMatches(),
  ]);
  return NextResponse.json({ live, upcoming, recent });
}

export async function GET(request: Request) {
  if (!authorizeCron(request)) return jsonError("Unauthorized", 401);
  return NextResponse.json({
    ok: true,
    message: "POST to this endpoint with the same Authorization header to run a sync.",
  });
}
