import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/auth";

export default async function AdminIndexPage() {
  await requireAdmin();
  redirect("/admin/shops");
}
