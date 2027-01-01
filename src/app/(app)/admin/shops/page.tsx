import { Building2Icon } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireAdmin } from "@/server/auth";

export default async function AdminShopsPage() {
  await requireAdmin();

  return (
    <PageContainer size="wide">
      <PageHeader
        title="Organization shops"
        description="Create shops for student organizations, invite their first owner, or deactivate closed shops."
      />
      <EmptyState
        icon={Building2Icon}
        title="No organization shops listed yet"
        description="Active and deactivated VSU organization shops will be managed from this directory."
      />
    </PageContainer>
  );
}
