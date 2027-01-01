import { MailOpenIcon } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { getInvitationCount } from "@/features/shops/queries";
import { requireUser } from "@/server/auth";

export default async function InvitationsPage() {
  const user = await requireUser();
  const count = await getInvitationCount(user.id);

  return (
    <PageContainer size="narrow">
      <PageHeader
        title="Shop invitations"
        description="Accept an organization invite to help manage products, payments, and booth pickups."
      />
      {count > 0 ? (
        <Alert
          variant="accent"
          title={count === 1 ? "1 pending shop invitation" : `${count} pending shop invitations`}
        >
          You have been invited to join a student organization shop. Invitation actions will appear here.
        </Alert>
      ) : (
        <EmptyState
          icon={MailOpenIcon}
          title="No pending invitations"
          description="When a shop owner invites your Google email as owner or staff, it will appear here."
        />
      )}
    </PageContainer>
  );
}
