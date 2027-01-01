"use client";

import { Building2Icon, LandmarkIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const adminItems = [
  { href: "/admin/shops", label: "Shops", icon: Building2Icon },
  { href: "/admin/providers", label: "Payment providers", icon: LandmarkIcon },
];

function AdminNav() {
  const pathname = usePathname();

  return (
    <div className="sticky top-14 z-20 border-b border-sidebar-border bg-sidebar/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-wide flex-col gap-2.5 px-page-x py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-md bg-secondary text-primary">
            <ShieldCheckIcon className="size-4" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold text-sidebar-foreground">Platform administration</p>
            <p className="text-xs text-muted-foreground">
              Organization shops and shared payment providers
            </p>
          </div>
        </div>

        <nav
          aria-label="Platform administration"
          className="inline-flex w-fit items-center gap-1 rounded-lg border border-sidebar-border bg-background/70 p-1"
        >
          {adminItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export { AdminNav };
