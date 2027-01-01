import { BuyerBottomNav } from "@/components/layout/buyer-nav";
import { getInvitationCount } from "@/features/shops/queries";
import { requireUser } from "@/server/auth";

export default async function BuyerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const invitationCount = await getInvitationCount(user.id);

  return (
    <>
      <main id="main-content" className="flex-1 pb-18 md:pb-0">
        {children}
      </main>
      <BuyerBottomNav invitationCount={invitationCount} />
    </>
  );
}
