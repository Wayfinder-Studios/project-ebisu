import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const pageContainerVariants = cva("mx-auto w-full px-page-x py-6 sm:px-6 sm:py-8", {
  variants: {
    size: {
      narrow: "max-w-narrow",
      content: "max-w-content",
      wide: "max-w-wide",
    },
  },
  defaultVariants: {
    size: "content",
  },
});

function PageContainer({
  className,
  size,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof pageContainerVariants>) {
  return <div data-slot="page-container" className={cn(pageContainerVariants({ size }), className)} {...props} />;
}

export { PageContainer, pageContainerVariants };
