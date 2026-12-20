import { eq, sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { profiles } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { saveProfile } from "./save-profile";

it("creates a plain buyer once and keeps their edits on later sign-ins", async () => {
  const { db } = await createTestDb();
  const id = crypto.randomUUID();
  await db.execute(sql`insert into auth.users values (${id})`);
  const user = { id, email: "Juan@Example.com", user_metadata: { full_name: "Juan Cruz" } };

  await saveProfile(db, user);
  const [first] = await db.select().from(profiles);
  expect(first).toMatchObject({ email: "juan@example.com", name: "Juan Cruz", isAdmin: false });

  await db.update(profiles).set({ name: "JC", mobile: "0900" }).where(eq(profiles.id, id));
  await saveProfile(db, user);
  expect(await db.select().from(profiles)).toEqual([{ ...first, name: "JC", mobile: "0900" }]);
});
