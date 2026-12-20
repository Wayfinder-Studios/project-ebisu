import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Used for sign-in only. All data goes through Drizzle. */
export async function createSupabase() {
  const store = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll(all) {
          try {
            for (const { name, value, options } of all) store.set(name, value, options);
          } catch {
            // Pages can't set cookies. src/proxy.ts already refreshed the session.
          }
        },
      },
    },
  );
}
