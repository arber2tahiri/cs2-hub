/**
 * Pulls fixtures/results (and stats when the plan allows it) from PandaScore.
 *
 * Requires PANDASCORE_API_TOKEN. Without a token this script exits with a
 * clear message instead of writing placeholder data.
 *
 * Usage:
 *   npm run sync:pandascore             # live + upcoming + recent
 *   npm run sync:pandascore -- live     # live only
 *   npm run sync:pandascore -- upcoming
 *   npm run sync:pandascore -- recent
 */
import { config as loadEnv } from "dotenv";
import { closeDb } from "../lib/db";
import { syncLiveMatches, syncUpcomingMatches, syncRecentMatches } from "../lib/sync";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const mode = (process.argv[2] ?? "all").toLowerCase();
  if (!process.env.PANDASCORE_API_TOKEN) {
    console.error(
      "PandaScore is not configured. Set PANDASCORE_API_TOKEN in .env.local to enable live data.\n" +
        "No live scores are generated without a real provider token.",
    );
    process.exitCode = 2;
    return;
  }

  const jobs: Array<[string, () => Promise<{ ok: boolean; items: number; message?: string }>]> = [];
  if (mode === "all" || mode === "live") jobs.push(["live", () => syncLiveMatches(true)]);
  if (mode === "all" || mode === "upcoming") jobs.push(["upcoming", syncUpcomingMatches]);
  if (mode === "all" || mode === "recent") jobs.push(["recent", syncRecentMatches]);

  for (const [name, job] of jobs) {
    const result = await job();
    console.log(
      `${result.ok ? "✓" : "✗"} ${name}: ${result.items} item(s)${result.message ? ` — ${result.message}` : ""}`,
    );
  }
  await closeDb();
}

main().catch(async (error) => {
  console.error("✗ Sync failed:", error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
