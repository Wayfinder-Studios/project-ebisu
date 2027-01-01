"use client";

import { useEffect } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageContainer } from "@/components/ui/page-container";

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <PageContainer size="narrow">
      <div className="space-y-4">
        <Alert variant="destructive" title="Something went wrong loading this screen">
          Your orders and shop records are safe. Try reloading this view.
        </Alert>
        <Button type="button" size="lg" onClick={() => retry()}>
          Try again
        </Button>
      </div>
    </PageContainer>
  );
}
