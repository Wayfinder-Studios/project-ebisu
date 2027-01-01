import { ShoppingBagIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";
import { PageHeader } from "@/components/ui/page-header";
import { requireUser } from "@/server/auth";

export default async function CartPage() {
  await requireUser();

  return (
    <PageContainer>
      <PageHeader
        title="Your cart"
        description="Items are grouped one cart per shop so each transfer goes straight to that organization."
      />
      <EmptyState
        icon={ShoppingBagIcon}
        title="Your cart is empty"
        description="Pick sizes, colors, and quantities from the catalog to start an order."
        action={
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Browse catalog
          </Link>
        }
      />
    </PageContainer>
  );
}
