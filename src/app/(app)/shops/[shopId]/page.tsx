import { CheckCheckIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopVerifyPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Verify payments"
        description="Check transfer screenshots, reference numbers, and amounts before marking orders paid."
      />
      <EmptyState
        icon={CheckCheckIcon}
        title="No transfers waiting for review"
        description="Pending GCash, Maya, and bank transfer orders for this shop will queue here."
      />
    </PageContainer>
  );
}
