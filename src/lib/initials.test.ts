import { expect, it } from "vitest";
import { initialsOf } from "./initials";

it("picks the first letter of the first two words", () => {
  expect(initialsOf("Supreme Student Council")).toBe("SS");
  expect(initialsOf("  Test   Shop  ")).toBe("TS");
});

it("falls back cleanly for one-word or blank names", () => {
  expect(initialsOf("Ebisu")).toBe("EB");
  expect(initialsOf("A")).toBe("A");
  expect(initialsOf("   ")).toBe("?");
});
