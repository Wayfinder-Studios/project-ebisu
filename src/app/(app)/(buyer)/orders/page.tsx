import { ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/server/auth";

export default async function MyOrdersPage() {
  await requireUser();

  return (
    <PageContainer>
      <PageHeader
        title="My orders"
        description="Track payment verification and open your pickup pass once an order is marked paid."
      />
      <EmptyState
        icon={ReceiptTextIcon}
        title="No orders yet"
        description="Orders you submit online or pay in cash at a campus booth will appear here."
        action={
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Browse catalog
          </Link>
        }
      />
    </PageContainer>
  );
}
