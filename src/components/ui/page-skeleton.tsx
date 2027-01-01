import { Skeleton } from "@/components/ui/skeleton";

/** Loading placeholder shaped like a page header over a grid of cards. */
function PageSkeleton({ cards = 6 }: { cards?: number }) {
  return (
    <div data-slot="page-skeleton" aria-busy="true">
      <span className="sr-only" role="status">
        Loading
      </span>
      <Skeleton className="h-8 w-52" />
      <Skeleton className="mt-2 h-4 w-80 max-w-full" />
      <div className="mt-section grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: cards }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export { PageSkeleton };
