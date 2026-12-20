import "server-only";

import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

/** Any Drizzle database or transaction with our schema, including the test database. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing. Copy .env.example to .env.local and fill it in.");

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as unknown as { client?: postgres.Sql };
// Supabase's transaction pooler doesn't support prepared statements.
const client = globalForDb.client ?? postgres(url, { prepare: false });
if (process.env.NODE_ENV !== "production") globalForDb.client = client;

export const db: Db = drizzle(client, { schema });
