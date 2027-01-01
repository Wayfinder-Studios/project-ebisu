import { StoreIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopProfilePage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "owner");

  return (
    <PageContainer>
      <PageHeader
        title="Shop profile"
        description="Update your organization's public shop name, description, logo, and banner."
      />
      <EmptyState
        icon={StoreIcon}
        title="Shop profile settings"
        description="Owners can edit the organization's storefront details and R2 media here."
      />
    </PageContainer>
  );
}
