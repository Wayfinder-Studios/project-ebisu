import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  DEV_SUPABASE_PROJECT_ID,
  assertSeedAllowed,
  readSeedEmails,
  resolveSeedAccounts,
  type SeedEmails,
} from "./seed";
import { createTestDb } from "./test-db";

const DEV_POOLER_URL = `postgresql://postgres.${DEV_SUPABASE_PROJECT_ID}:pw@aws-1-eu-west-1.pooler.supabase.com:5432/postgres`;
const DEV_DIRECT_URL = `postgresql://postgres:pw@db.${DEV_SUPABASE_PROJECT_ID}.supabase.co:5432/postgres`;
const PROD_POOLER_URL = "postgresql://postgres.otherprodprojectref:pw@aws-1-eu-west-1.pooler.supabase.com:5432/postgres";

const VALID_ENV: Record<string, string | undefined> = {
  SEED_ADMIN_1_EMAIL: "Admin1@Test.Local",
  SEED_ADMIN_2_EMAIL: "admin2@test.local",
  SEED_BUYER_1_EMAIL: "buyer1@test.local",
  SEED_BUYER_2_EMAIL: "buyer2@test.local",
  SEED_SHOP_1_OWNER_EMAIL: "owner1@test.local",
  SEED_SHOP_1_STAFF_EMAIL: "staff1@test.local",
  SEED_SHOP_2_OWNER_EMAIL: "owner2@test.local",
  SEED_SHOP_2_STAFF_EMAIL: "staff2@test.local",
};

describe("assertSeedAllowed", () => {
  it("allows dev Supabase URLs when not in production", () => {
    expect(() => assertSeedAllowed(DEV_POOLER_URL, {})).not.toThrow();
    expect(() => assertSeedAllowed(DEV_DIRECT_URL, { NODE_ENV: "development" })).not.toThrow();
    expect(() => assertSeedAllowed(DEV_POOLER_URL, { NODE_ENV: "test", VERCEL_ENV: "preview" })).not.toThrow();
  });

  it("refuses production environments even with a dev database URL", () => {
    expect(() => assertSeedAllowed(DEV_POOLER_URL, { VERCEL_ENV: "production" }))
      .toThrowError(expect.objectContaining({ code: "production_blocked" }));
    expect(() => assertSeedAllowed(DEV_POOLER_URL, { NODE_ENV: "production" }))
      .toThrowError(expect.objectContaining({ code: "production_blocked" }));
  });

  it("refuses non-dev or malformed database URLs even when NODE_ENV and VERCEL_ENV are unset", () => {
    expect(() => assertSeedAllowed(PROD_POOLER_URL, {}))
      .toThrowError(expect.objectContaining({ code: "production_blocked" }));
    expect(() => assertSeedAllowed(`postgresql://postgres:${DEV_SUPABASE_PROJECT_ID}@db.other.supabase.co:5432/postgres`, {}))
      .toThrowError(expect.objectContaining({ code: "production_blocked" }));
    expect(() => assertSeedAllowed("not-a-url", {}))
      .toThrowError(expect.objectContaining({ code: "production_blocked" }));
  });
});

describe("readSeedEmails", () => {
  it("normalizes all 8 configured emails to lowercase", () => {
    const emails = readSeedEmails(VALID_ENV);
    expect(emails.admin1).toBe("admin1@test.local");
    expect(emails.shopBStaff).toBe("staff2@test.local");
  });

  it("refuses missing or malformed email variables without leaking values", () => {
    const badEnv = { ...VALID_ENV, SEED_BUYER_1_EMAIL: "not-an-email", SEED_SHOP_2_OWNER_EMAIL: "" };
    expect(() => readSeedEmails(badEnv)).toThrowError(expect.objectContaining({
      code: "missing_env",
      message: expect.stringContaining("SEED_BUYER_1_EMAIL"),
    }));
    expect(() => readSeedEmails(badEnv)).toThrowError(expect.objectContaining({
      message: expect.not.stringContaining("not-an-email"),
    }));
  });

  it("refuses duplicate emails across roles", () => {
    const dupEnv = { ...VALID_ENV, SEED_BUYER_2_EMAIL: VALID_ENV.SEED_BUYER_1_EMAIL };
    expect(() => readSeedEmails(dupEnv))
      .toThrowError(expect.objectContaining({ code: "duplicate_account" }));
  });
});

describe("resolveSeedAccounts", () => {
  it("matches existing auth.users rows and assigns default names", async () => {
    const t = await createTestDb();
    await t.db.execute(sql`alter table auth.users add column email text`);

    const emails: SeedEmails = readSeedEmails(VALID_ENV);
    const idByEmail = new Map<string, string>();
    for (const email of Object.values(emails)) {
      const id = crypto.randomUUID();
      idByEmail.set(email, id);
      await t.db.execute(sql`insert into auth.users (id, email) values (${id}, ${email})`);
    }

    const resolved = await resolveSeedAccounts(t.db, emails);
    expect(resolved.admin1).toEqual({
      id: idByEmail.get(emails.admin1),
      email: emails.admin1,
      name: "Test Admin",
    });
    expect(resolved.shopAOwner).toEqual({
      id: idByEmail.get(emails.shopAOwner),
      email: emails.shopAOwner,
      name: "Test Owner",
    });
  });

  it("refuses when any configured account is missing from auth.users", async () => {
    const t = await createTestDb();
    await t.db.execute(sql`alter table auth.users add column email text`);
    const emails = readSeedEmails(VALID_ENV);

    await expect(resolveSeedAccounts(t.db, emails)).rejects.toMatchObject({ code: "missing_auth_user" });
  });
});
