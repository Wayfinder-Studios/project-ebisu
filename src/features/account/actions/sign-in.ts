"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabase } from "@/server/supabase";

export async function signIn() {
  const origin = (await headers()).get("origin");
  const supabase = await createSupabase();
  const { data } = await supabase.auth.signInWithOAuth({
    provider: "google",
    // Supabase only accepts URLs on its redirect list.
    options: { redirectTo: `${origin}/auth/callback`, queryParams: { prompt: "select_account" } },
  });
  redirect(data.url ?? "/sign-in?error=1");
}
