import { formatPeso } from "@/lib/money";
import { cn } from "@/lib/utils";

/** A peso amount in tabular mono digits, so columns of prices line up. */
function Money({ centavos, className, ...props }: React.ComponentProps<"span"> & { centavos: number }) {
  return (
    <span data-slot="money" className={cn("font-mono tabular-nums", className)} {...props}>
      {formatPeso(centavos)}
    </span>
  );
}

export { Money };
