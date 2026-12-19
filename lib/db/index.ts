import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { INIT_SQL } from "./bootstrap";
import * as schema from "./schema";

export type AppDb = PgDatabase<PgQueryResultHKT, typeof schema>;

type DbGlobal = {
  __cs2hubDb?: Promise<AppDb>;
  __cs2hubClient?: { close: () => Promise<void> };
};

const globalForDb = globalThis as unknown as DbGlobal;

async function createDatabase(): Promise<AppDb> {
  const url = process.env.DATABASE_URL?.trim();

  if (url) {
    const client = postgres(url, {
      max: Number(process.env.DATABASE_POOL_SIZE ?? 5),
      prepare: false,
      idle_timeout: 20,
      connect_timeout: 15,
      // INIT_SQL uses IF NOT EXISTS; suppress the expected NOTICE noise.
      onnotice: () => {},
    });
    const db = drizzlePostgres(client, { schema });
    if (process.env.AUTO_MIGRATE !== "false") {
      await client.unsafe(INIT_SQL);
    }
    globalForDb.__cs2hubClient = { close: () => client.end({ timeout: 5 }) };
    return db as unknown as AppDb;
  }

  // Local zero-config mode: a real, embedded PostgreSQL engine (PGlite)
  // persisted to disk. Identical SQL dialect and schema to production.
  const dataDir = process.env.PGLITE_PATH
    ? path.resolve(process.env.PGLITE_PATH)
    : path.join(process.cwd(), ".data", "pglite");

  const pglite = new PGlite(dataDir);
  await pglite.waitReady;
  await pglite.exec(INIT_SQL);
  const db = drizzlePglite(pglite, { schema });
  globalForDb.__cs2hubClient = { close: () => pglite.close() };
  return db as unknown as AppDb;
}

/**
 * Returns the singleton database client, creating the schema on first use.
 * Safe to call from Server Components, Server Actions and route handlers.
 */
export function getDb(): Promise<AppDb> {
  if (!globalForDb.__cs2hubDb) {
    globalForDb.__cs2hubDb = createDatabase().catch((error) => {
      globalForDb.__cs2hubDb = undefined;
      throw error;
    });
  }
  return globalForDb.__cs2hubDb;
}

export async function closeDb(): Promise<void> {
  await globalForDb.__cs2hubClient?.close();
  globalForDb.__cs2hubDb = undefined;
  globalForDb.__cs2hubClient = undefined;
}

export { schema };

