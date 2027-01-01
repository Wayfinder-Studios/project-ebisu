import { ShirtIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopProductsPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Products and pre-orders"
        description="Manage variants, stock, custom fields, and pre-order MOQ progress."
      />
      <EmptyState
        icon={ShirtIcon}
        title="No products in this shop yet"
        description="Add shirts, lanyards, or deadline-based pre-orders to list them in the campus catalog."
      />
    </PageContainer>
  );
}
