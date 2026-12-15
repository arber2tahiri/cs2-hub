import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { isAdminEmail, isSameOrigin, jsonError } from "@/lib/http";
import { syncLiveMatches, syncUpcomingMatches, syncRecentMatches } from "@/lib/sync";

const schema = z.object({
  mode: z.enum(["live", "upcoming", "recent", "all"]).default("all"),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonError("Invalid origin", 403);
  const user = await getCurrentUser();
  if (!user) return jsonError("Unauthorized", 401);
  if (user.role !== "admin" && !isAdminEmail(user.email)) {
    return jsonError("Administrator access required.", 403);
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Invalid request.", 422);
  const { mode } = parsed.data;

  const results: Array<{ job: string; ok: boolean; items: number; message?: string }> = [];
  if (mode === "all" || mode === "live") {
    results.push({ job: "live", ...(await syncLiveMatches(true)) });
  }
  if (mode === "all" || mode === "upcoming") {
    results.push({ job: "upcoming", ...(await syncUpcomingMatches()) });
  }
  if (mode === "all" || mode === "recent") {
    results.push({ job: "recent", ...(await syncRecentMatches()) });
  }

  return NextResponse.json({ results });
}
