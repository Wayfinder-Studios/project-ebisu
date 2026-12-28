import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { authUsers } from "drizzle-orm/supabase";
import postgres from "postgres";
import { z } from "zod";
import type { Db } from "./index";
import * as schema from "./schema";
import { SeedError, seedSampleData, type SeedAccounts } from "./seed-data";

// Hard-bound to the ebisu-dev Supabase project so a production URL in .env.local can never be seeded.
export const DEV_SUPABASE_PROJECT_ID = "hohdahvtrpsviyqkgcdf";

const ROLE_ENV_KEYS = {
  admin1: { envKey: "SEED_ADMIN_1_EMAIL", defaultName: "Test Admin" },
  admin2: { envKey: "SEED_ADMIN_2_EMAIL", defaultName: "Test Admin 2" },
  buyer1: { envKey: "SEED_BUYER_1_EMAIL", defaultName: "Test Buyer" },
  buyer2: { envKey: "SEED_BUYER_2_EMAIL", defaultName: "Test Buyer 2" },
  shopAOwner: { envKey: "SEED_SHOP_1_OWNER_EMAIL", defaultName: "Test Owner" },
  shopAStaff: { envKey: "SEED_SHOP_1_STAFF_EMAIL", defaultName: "Test Staff" },
  shopBOwner: { envKey: "SEED_SHOP_2_OWNER_EMAIL", defaultName: "Test Owner 2" },
  shopBStaff: { envKey: "SEED_SHOP_2_STAFF_EMAIL", defaultName: "Test Staff 2" },
} as const;

type RoleKey = keyof typeof ROLE_ENV_KEYS;
export type SeedEmails = Record<RoleKey, string>;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

function targetsDevProject(databaseUrl: string) {
  try {
    const parsed = new URL(databaseUrl);
    const isPostgres = parsed.protocol === "postgresql:" || parsed.protocol === "postgres:";
    if (!isPostgres) return false;
    const isDevPooler = parsed.hostname.endsWith(".pooler.supabase.com")
      && parsed.username.endsWith(`.${DEV_SUPABASE_PROJECT_ID}`);
    const isDevDirect = parsed.hostname === `db.${DEV_SUPABASE_PROJECT_ID}.supabase.co`;
    return isDevPooler || isDevDirect;
  } catch {
    return false;
  }
}

/** Never allow seeding sample data in production or against any non-dev database. */
export function assertSeedAllowed(databaseUrl: string, env: Record<string, string | undefined> = process.env) {
  if (env.VERCEL_ENV === "production" || env.NODE_ENV === "production") {
    throw new SeedError("production_blocked", "Refusing to seed sample data in production.");
  }
  if (!targetsDevProject(databaseUrl)) {
    throw new SeedError("production_blocked", "Refusing to seed: database URL does not target the dev Supabase project.");
  }
}

export function readSeedEmails(env: Record<string, string | undefined> = process.env): SeedEmails {
  const missing: string[] = [];
  const entries = {} as Record<RoleKey, string>;

  for (const [role, { envKey }] of Object.entries(ROLE_ENV_KEYS) as [RoleKey, { envKey: string; defaultName: string }][]) {
    const parsed = emailSchema.safeParse(env[envKey] ?? "");
    if (!parsed.success) {
      missing.push(envKey);
      continue;
    }
    entries[role] = parsed.data;
  }

  if (missing.length > 0) {
    throw new SeedError(
      "missing_env",
      `Set valid test account emails in .env.local for: ${missing.join(", ")}`,
    );
  }

  if (new Set(Object.values(entries)).size !== Object.keys(ROLE_ENV_KEYS).length) {
    throw new SeedError("duplicate_account", "Each SEED_*_EMAIL variable must point to a distinct account.");
  }

  return entries;
}

/** Matches configured test emails to existing Supabase auth.users rows. */
export async function resolveSeedAccounts(db: Db, emails: SeedEmails): Promise<SeedAccounts> {
  const normalized = Object.values(emails);
  const matchedUsers = await db
    .select({ id: authUsers.id, email: authUsers.email })
    .from(authUsers)
    .where(inArray(sql`lower(${authUsers.email})`, normalized));

  const userByEmail = new Map(
    matchedUsers
      .filter((user): user is { id: string; email: string } => typeof user.email === "string")
      .map((user) => [user.email.toLowerCase(), user.id]),
  );

  const missingRoles = (Object.entries(ROLE_ENV_KEYS) as [RoleKey, { envKey: string; defaultName: string }][])
    .filter(([role]) => !userByEmail.has(emails[role]))
    .map(([, { envKey }]) => envKey);

  if (missingRoles.length > 0) {
    throw new SeedError(
      "missing_auth_user",
      `No auth.users account found for: ${missingRoles.join(", ")}. Create the test users in dev Supabase first.`,
    );
  }

  const resolved = {} as SeedAccounts;
  for (const [role, { defaultName }] of Object.entries(ROLE_ENV_KEYS) as [RoleKey, { envKey: string; defaultName: string }][]) {
    const email = emails[role];
    resolved[role] = {
      id: userByEmail.get(email)!,
      email,
      name: defaultName,
    };
  }
  return resolved;
}

async function main() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");

  const url = process.env.MIGRATION_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) {
    throw new SeedError("missing_env", "Set MIGRATION_DATABASE_URL or DATABASE_URL in .env.local.");
  }
  assertSeedAllowed(url, process.env);

  const emails = readSeedEmails(process.env);
  const client = postgres(url, { prepare: false });
  const db: Db = drizzle(client, { schema });
  try {
    const accounts = await resolveSeedAccounts(db, emails);
    await seedSampleData(db, accounts);
    console.log("Sample data is ready.");
  } finally {
    await client.end();
  }
}

const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  main().catch((cause) => {
    if (cause instanceof SeedError) {
      console.error(`Seed stopped (${cause.code}): ${cause.message}`);
    } else {
      // Log the underlying database/network cause, avoiding Drizzle query params (emails/references).
      const detail = cause instanceof Error && "cause" in cause && cause.cause ? cause.cause : cause;
      console.error("Could not seed sample data:", detail);
    }
    process.exit(1);
  });
}
