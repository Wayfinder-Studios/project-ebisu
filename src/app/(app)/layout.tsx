import { AppHeader } from "@/components/layout/app-header";
import { getInvitationCount, getMyShops } from "@/features/shops/queries";
import { requireUser } from "@/server/auth";

export default async function AppShellLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [shops, invitationCount] = await Promise.all([
    getMyShops(user.id),
    getInvitationCount(user.id),
  ]);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader
        user={{ name: user.name, email: user.email, isAdmin: user.isAdmin }}
        shops={shops}
        invitationCount={invitationCount}
      />
      {children}
    </div>
  );
}
