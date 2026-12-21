import { afterEach, expect, it, vi } from "vitest";
import { devSignInEnabled } from "./dev-sign-in";

afterEach(() => vi.unstubAllEnvs());

it("is off unless the flag is set", () => {
  vi.stubEnv("VERCEL_ENV", "");
  vi.stubEnv("DEV_PASSWORD_SIGNIN", "");
  expect(devSignInEnabled()).toBe(false);
  vi.stubEnv("DEV_PASSWORD_SIGNIN", "true");
  expect(devSignInEnabled()).toBe(true);
});

it("stays off on Vercel production even if the flag is set", () => {
  vi.stubEnv("DEV_PASSWORD_SIGNIN", "true");
  vi.stubEnv("VERCEL_ENV", "production");
  expect(devSignInEnabled()).toBe(false);
});
