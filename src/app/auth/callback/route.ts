import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { saveProfile } from "@/features/account/save-profile";
import { createSupabase } from "@/server/supabase";

/** Google sends people back here after they sign in. */
export async function GET(request: NextRequest) {
  const failed = NextResponse.redirect(new URL("/sign-in?error=1", request.url));
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return failed;

  const supabase = await createSupabase();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Sign-in failed:", error.message);
    return failed;
  }

  try {
    if (!data.user.app_metadata.providers?.includes("google")) throw new Error("Not a Google account");
    await saveProfile(db, data.user);
  } catch (cause) {
    console.error("Could not save profile:", cause);
    await supabase.auth.signOut({ scope: "local" });
    return failed;
  }
  return NextResponse.redirect(new URL("/", request.url));
}
