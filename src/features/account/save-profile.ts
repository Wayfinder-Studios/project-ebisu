import type { Db } from "@/db";
import { profiles } from "@/db/schema";

type GoogleUser = {
  id: string;
  email?: string;
  user_metadata: { full_name?: string; name?: string };
};

/** Creates the profile on first sign-in. Later sign-ins keep the name the person chose. */
export async function saveProfile(db: Db, user: GoogleUser) {
  if (!user.email) throw new Error("Google account has no email");
  const email = user.email.toLowerCase();
  const name = user.user_metadata.full_name || user.user_metadata.name || email.split("@")[0];
  await db.insert(profiles).values({ id: user.id, email, name })
    .onConflictDoUpdate({ target: profiles.id, set: { email } });
}
