import { expect, it } from "vitest";
import { formatPeso } from "./money";

it("shows centavos as pesos with two decimals", () => {
  expect(formatPeso(25000)).toBe("₱250.00");
  expect(formatPeso(5)).toBe("₱0.05");
  expect(formatPeso(0)).toBe("₱0.00");
});

it("groups thousands so large totals stay readable", () => {
  expect(formatPeso(123456789)).toBe("₱1,234,567.89");
});
