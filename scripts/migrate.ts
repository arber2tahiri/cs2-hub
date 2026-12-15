/**
 * Applies the schema to the configured database.
 *
 * - With DATABASE_URL set: connects to PostgreSQL/Neon and executes the
 *   idempotent DDL.
 * - Without DATABASE_URL: creates the embedded PGlite database in ./.data.
 *
 * Usage: npm run db:migrate
 */
import { config as loadEnv } from "dotenv";
import { getDb, closeDb } from "../lib/db";

loadEnv({ path: ".env.local" });
loadEnv();

async function main() {
  const target = process.env.DATABASE_URL ? "PostgreSQL (DATABASE_URL)" : "embedded PGlite (.data/pglite)";
  console.log(`Applying schema to ${target}...`);
  await getDb();
  console.log("✓ Schema is up to date.");
  await closeDb();
}

main().catch(async (error) => {
  console.error("✗ Migration failed:", error);
  await closeDb().catch(() => undefined);
  process.exit(1);
});
