import { expect, it } from "vitest";
import { profiles } from "./schema";
import { createTestDb } from "./test-db";

it("creates separate, isolated databases", async () => {
  const first = await createTestDb();
  const second = await createTestDb();

  await first.addUser();

  expect(await first.db.select().from(profiles)).toHaveLength(1);
  expect(await second.db.select().from(profiles)).toHaveLength(0);
});
