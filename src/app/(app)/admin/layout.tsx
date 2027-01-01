import { AdminNav } from "@/components/layout/admin-nav";
import { requireAdmin } from "@/server/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="flex flex-1 flex-col">
      <AdminNav />
      <main id="main-content" className="flex-1">
        {children}
      </main>
    </div>
  );
}
