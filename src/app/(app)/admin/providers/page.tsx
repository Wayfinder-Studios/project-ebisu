import { LandmarkIcon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireAdmin } from "@/server/auth";

export default async function AdminProvidersPage() {
  await requireAdmin();

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Payment providers"
        description="Maintain the shared list of e-wallets and banks that shops pick for receiving accounts."
      />
      <EmptyState
        icon={LandmarkIcon}
        title="Shared provider registry"
        description="GCash, Maya, and bank providers will appear here to add, rename, or retire."
      />
    </PageContainer>
  );
}
