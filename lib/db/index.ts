import "server-only";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * DATABASE_URL set: Neon over HTTP (production, Vercel).
 * DATABASE_URL unset: an embedded Postgres (PGlite) in .data/pglite, migrated on first use,
 * so the console runs locally with no services. Neon HTTP has no transactions; don't use them.
 */
async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle({ client: neon(url), schema }) as unknown as Db;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set");
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const dir = path.join(process.cwd(), ".data", "pglite");
  await mkdir(dir, { recursive: true });
  const client = new PGlite(dir);
  const local = drizzle({ client, schema });
  await migrate(local, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  return local as unknown as Db;
}

const g = globalThis as unknown as { __leapDb?: Promise<Db> };

/** Lazily created (and cached across hot reloads) so `next build` needs no database. */
export function db(): Promise<Db> {
  g.__leapDb ??= createDb().catch((e) => {
    g.__leapDb = undefined;
    throw e;
  });
  return g.__leapDb;
}

export { schema };
