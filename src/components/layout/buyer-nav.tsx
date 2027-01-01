"use client";

import { MailOpenIcon, ReceiptTextIcon, ShoppingBagIcon, StoreIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function isCatalogPath(pathname: string) {
  return pathname === "/" || pathname.startsWith("/products");
}

function BuyerTopNav({ invitationCount }: { invitationCount: number }) {
  const pathname = usePathname();
  const inWorkspace = pathname.startsWith("/shops") || pathname.startsWith("/admin");

  const links = [
    { href: "/", label: "Catalog", active: !inWorkspace && isCatalogPath(pathname) },
    {
      href: "/cart",
      label: "Cart",
      active: !inWorkspace && (pathname.startsWith("/cart") || pathname.startsWith("/checkout")),
    },
    { href: "/orders", label: "My orders", active: !inWorkspace && pathname.startsWith("/orders") },
  ];

  return (
    <nav aria-label="Buyer navigation" className="hidden items-center gap-1 md:flex">
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "inline-flex h-9 items-center rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            item.active
              ? "bg-secondary text-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
      {invitationCount > 0 && (
        <Link
          href="/invitations"
          aria-current={!inWorkspace && pathname.startsWith("/invitations") ? "page" : undefined}
          className={cn(
            "inline-flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            !inWorkspace && pathname.startsWith("/invitations")
              ? "bg-accent text-accent-foreground"
              : "text-foreground hover:bg-accent/70",
          )}
        >
          Invitations
          <Badge variant="accent" className="font-mono tabular-nums">
            {invitationCount}
          </Badge>
        </Link>
      )}
    </nav>
  );
}

function BuyerBottomNav({ invitationCount }: { invitationCount: number }) {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Catalog", icon: StoreIcon, active: isCatalogPath(pathname) },
    {
      href: "/cart",
      label: "Cart",
      icon: ShoppingBagIcon,
      active: pathname.startsWith("/cart") || pathname.startsWith("/checkout"),
    },
    { href: "/orders", label: "My orders", icon: ReceiptTextIcon, active: pathname.startsWith("/orders") },
    invitationCount > 0
      ? {
          href: "/invitations",
          label: "Invites",
          icon: MailOpenIcon,
          active: pathname.startsWith("/invitations"),
          badge: invitationCount,
        }
      : {
          href: "/account",
          label: "Account",
          icon: UserRoundIcon,
          active: pathname.startsWith("/account") || pathname.startsWith("/invitations"),
        },
  ];

  return (
    <nav
      aria-label="Buyer mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4 px-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-md py-1.5 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  item.active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="size-5" aria-hidden />
                  {"badge" in item && item.badge ? (
                    <span className="absolute -top-1.5 -right-3 inline-flex min-w-4 items-center justify-center rounded-full bg-brand-accent px-1 font-mono text-xs leading-4 font-semibold text-brand-accent-foreground tabular-nums">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export { BuyerBottomNav, BuyerTopNav };
