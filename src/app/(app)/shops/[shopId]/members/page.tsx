import { UsersIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopMembersPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "owner");

  return (
    <PageContainer>
      <PageHeader
        title="Members"
        description="Invite officers by Google email, update owner or staff roles, and manage handovers."
      />
      <EmptyState
        icon={UsersIcon}
        title="Team roster and invitations"
        description="Active owners, staff members, and pending one-time invitations for this shop appear here."
      />
    </PageContainer>
  );
}
