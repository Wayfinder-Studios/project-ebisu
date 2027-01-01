import { ClipboardListIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopOrdersPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Orders and exports"
        description="Review orders per product, record refunds, and export variant counts for suppliers."
      />
      <EmptyState
        icon={ClipboardListIcon}
        title="No shop orders yet"
        description="Orders placed for this shop's products will appear here for tracking and CSV export."
      />
    </PageContainer>
  );
}
