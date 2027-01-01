"use client";

import { CheckIcon, CopyIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CopyStatus = "idle" | "copied" | "failed";

const labels: Record<CopyStatus, string> = { idle: "Copy", copied: "Copied", failed: "Copy failed" };

function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch (cause) {
      console.error("Could not copy to the clipboard:", cause);
      setStatus("failed");
    }
  }

  const Icon = status === "copied" ? CheckIcon : status === "failed" ? TriangleAlertIcon : CopyIcon;
  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      onClick={copy}
      aria-label={status === "idle" ? label : labels[status]}
      className={cn(status === "copied" && "text-success", status === "failed" && "text-destructive", className)}
    >
      <Icon aria-hidden />
      <span aria-live="polite">{labels[status]}</span>
    </Button>
  );
}

export { CopyButton };
