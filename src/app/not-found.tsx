import { CompassIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageContainer } from "@/components/ui/page-container";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center">
      <PageContainer size="narrow">
        <EmptyState
          icon={CompassIcon}
          title="Page not found"
          description="This link may have moved, or you may not have access to this shop."
          action={
            <Link href="/" className={buttonVariants({ size: "lg" })}>
              Back to catalog
            </Link>
          }
        />
      </PageContainer>
    </main>
  );
}
