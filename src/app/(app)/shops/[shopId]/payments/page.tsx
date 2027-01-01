import { HistoryIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireShopRole } from "@/server/auth";

export default async function ShopPaymentsPage({ params }: { params: Promise<{ shopId: string }> }) {
  const { shopId } = await params;
  await requireShopRole(shopId, "staff");

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Payment history"
        description="Filter every verified transfer and recorded cash sale by date, method, account, or staff."
      />
      <EmptyState
        icon={HistoryIcon}
        title="No payment records yet"
        description="Transfers and booth cash sales for this shop will be listed here with CSV export."
      />
    </PageContainer>
  );
}
