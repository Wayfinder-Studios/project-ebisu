"use server";

import { redirect } from "next/navigation";
import { createSupabase } from "@/server/supabase";

export async function signOut() {
  const supabase = await createSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
