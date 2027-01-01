import { cva, type VariantProps } from "class-variance-authority";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg border p-card text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        info: "border-info/25 bg-info/8 [&>svg]:text-info [&_[data-slot=alert-title]]:text-info",
        success: "border-success/25 bg-success/8 [&>svg]:text-success [&_[data-slot=alert-title]]:text-success",
        warning: "border-warning/30 bg-warning/10 [&>svg]:text-warning [&_[data-slot=alert-title]]:text-warning",
        destructive:
          "border-destructive/25 bg-destructive/8 [&>svg]:text-destructive [&_[data-slot=alert-title]]:text-destructive",
        accent:
          "border-brand-accent/30 bg-accent [&>svg]:text-accent-foreground [&_[data-slot=alert-title]]:text-accent-foreground",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

const icons = {
  info: InfoIcon,
  success: CircleCheckIcon,
  warning: TriangleAlertIcon,
  destructive: CircleAlertIcon,
  accent: Undo2Icon,
};

type AlertProps = Omit<React.ComponentProps<"div">, "title"> &
  VariantProps<typeof alertVariants> & { title?: React.ReactNode };

/** A callout that always pairs its color with an icon and a written title. Errors announce themselves. */
function Alert({ variant = "info", title, children, className, role, ...props }: AlertProps) {
  const Icon = icons[variant ?? "info"];
  return (
    <div
      data-slot="alert"
      role={role ?? (variant === "destructive" ? "alert" : "status")}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      <Icon aria-hidden />
      {title && (
        <p data-slot="alert-title" className="font-medium">
          {title}
        </p>
      )}
      {children && <div className="col-start-2 leading-relaxed text-foreground/80">{children}</div>}
    </div>
  );
}

export { Alert, alertVariants };
