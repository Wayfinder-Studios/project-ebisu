import { PackageCheckIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopPickupPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer>
      <PageHeader
        title="Hand out items"
        description="Look up a buyer's pickup code at the booth and release each paid order line."
      />
      <EmptyState
        icon={PackageCheckIcon}
        title="Ready for booth pickup lookup"
        description="Enter a paid order's pickup code here to verify items, custom fields, and hand-out history."
      />
    </PageContainer>
  );
}
