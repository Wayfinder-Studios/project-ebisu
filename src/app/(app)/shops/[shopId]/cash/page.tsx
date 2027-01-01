import { BanknoteIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopCashOrderPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer>
      <PageHeader
        title="Record cash order"
        description="Take cash at the booth for in-stock items or pre-orders and issue a pickup code right away."
      />
      <EmptyState
        icon={BanknoteIcon}
        title="Cash sale desk"
        description="Pick live variants, look up the buyer's Google email, and record cash received."
      />
    </PageContainer>
  );
}
