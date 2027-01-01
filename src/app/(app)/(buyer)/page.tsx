import { StoreIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/server/auth";

export default async function CatalogPage() {
  await requireUser();

  return (
    <PageContainer>
      <PageHeader
        title="Campus catalog"
        description="Browse live shirts, lanyards, and pre-orders from active student organizations."
      />
      <EmptyState
        icon={StoreIcon}
        title="No live products listed yet"
        description="Products from active VSU student organizations will show up here once shops publish their catalog."
      />
    </PageContainer>
  );
}
