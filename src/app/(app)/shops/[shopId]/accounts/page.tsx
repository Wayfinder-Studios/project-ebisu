import { WalletCardsIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopPaymentAccountsPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "owner");

  return (
    <PageContainer>
      <PageHeader
        title="Payment accounts"
        description="Manage the GCash, Maya, and bank accounts buyers can pick at checkout."
      />
      <EmptyState
        icon={WalletCardsIcon}
        title="No receiving accounts added yet"
        description="Add an active payment account from the shared provider list so buyers can send transfers."
      />
    </PageContainer>
  );
}
