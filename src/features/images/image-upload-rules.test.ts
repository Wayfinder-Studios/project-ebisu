import { expect, it, vi } from "vitest";
import { shopMembers } from "@/db/schema";
import { createTestDb } from "@/db/test-db";
import { createImageUpload } from "@/server/image-storage";
import { issueImageUpload } from "./image-upload-rules";

vi.mock("@/server/image-storage", () => ({ createImageUpload: vi.fn() }));

it("refuses another shop's staff before issuing an upload URL", async () => {
  const t = await createTestDb();
  const [ownShop, otherShop] = [await t.addShop(), await t.addShop()];
  const staff = await t.addUser();
  await t.db.insert(shopMembers).values({ shopId: ownShop, userId: staff, role: "staff", invitedBy: staff, acceptedAt: new Date() });

  await expect(issueImageUpload(t.db, staff, "product", otherShop, "image/jpeg", 100))
    .rejects.toMatchObject({ code: "access_denied" });
  expect(createImageUpload).not.toHaveBeenCalled();
});

it("issues a product upload URL for that shop's staff", async () => {
  const t = await createTestDb();
  const shopId = await t.addShop();
  const staff = await t.addUser();
  await t.db.insert(shopMembers).values({ shopId, userId: staff, role: "staff", invitedBy: staff, acceptedAt: new Date() });
  vi.mocked(createImageUpload).mockResolvedValueOnce({ key: "key", url: "url", expiresIn: 60, maxBytes: 15 * 1024 * 1024 });

  await expect(issueImageUpload(t.db, staff, "product", shopId, "image/jpeg", 100))
    .resolves.toMatchObject({ key: "key" });
  expect(createImageUpload).toHaveBeenCalledWith("product", shopId, staff, "image/jpeg", 100);
});
