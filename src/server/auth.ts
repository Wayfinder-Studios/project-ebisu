import "server-only";

import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { hasShopRole, type ShopRole } from "./shop-access";
import { createSupabase } from "./supabase";

/** The signed-in person, or null. Looked up once per request. */
export const getUser = cache(async () => {
  const supabase = await createSupabase();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, data.claims.sub));
  return profile ?? null;
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/sign-in");
}

/** Start every shop query and action with this. Others get a 404, so shops stay hidden from outsiders. */
export async function requireShopRole(shopId: string, needed: ShopRole) {
  const user = await requireUser();
  if (!(await hasShopRole(db, user.id, shopId, needed))) notFound();
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}
