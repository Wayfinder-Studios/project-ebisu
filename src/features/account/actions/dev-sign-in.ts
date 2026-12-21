"use server";

import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { createSupabase } from "@/server/supabase";
import { devSignInEnabled } from "../dev-sign-in";
import { saveProfile } from "../save-profile";

export async function devSignIn(form: FormData) {
  if (!devSignInEnabled()) notFound();
  const email = form.get("email");
  const password = form.get("password");
  if (typeof email !== "string" || typeof password !== "string") redirect("/sign-in?error=1");

  const supabase = await createSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/sign-in?error=1");

  try {
    await saveProfile(db, data.user);
  } catch (cause) {
    console.error("Could not save profile:", cause);
    await supabase.auth.signOut({ scope: "local" });
    redirect("/sign-in?error=1");
  }
  redirect("/");
}
