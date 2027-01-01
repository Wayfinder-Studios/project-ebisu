import { cva, type VariantProps } from "class-variance-authority";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils";

const codeValueVariants = cva("font-mono font-semibold break-all tabular-nums", {
  variants: {
    size: {
      default: "text-base tracking-wide",
      lg: "text-3xl tracking-[0.2em]",
    },
  },
  defaultVariants: {
    size: "default",
  },
});

type CodeWellProps = VariantProps<typeof codeValueVariants> & {
  label: string;
  value: string;
  copyable?: boolean;
  className?: string;
};

/** A dashed well for codes people read aloud or type: pickup codes, references, account numbers. */
function CodeWell({ label, value, copyable = false, size, className }: CodeWellProps) {
  return (
    <div data-slot="code-well" className={cn("rounded-md border-2 border-dashed bg-muted/50 p-card", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-3">
        <span className={codeValueVariants({ size })}>{value}</span>
        {copyable && <CopyButton value={value} label={`Copy ${label.toLowerCase()}`} className="shrink-0" />}
      </div>
    </div>
  );
}

export { CodeWell };
