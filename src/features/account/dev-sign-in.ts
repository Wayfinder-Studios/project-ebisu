/**
 * Password sign-in for test accounts, for development only.
 * Production stays safe twice over: this flag is never set there, and the production
 * Supabase project keeps email sign-in turned off.
 */
export function devSignInEnabled() {
  return process.env.DEV_PASSWORD_SIGNIN === "true" && process.env.VERCEL_ENV !== "production";
}
