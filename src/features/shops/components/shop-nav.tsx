"use client";

import {
  BanknoteIcon,
  CheckCheckIcon,
  ClipboardListIcon,
  HistoryIcon,
  MenuIcon,
  PackageCheckIcon,
  ShirtIcon,
  StoreIcon,
  UsersIcon,
  WalletCardsIcon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ShopAvatar } from "@/features/shops/components/shop-avatar";
import type { MemberShopSummary } from "@/features/shops/queries";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  exact?: boolean;
};

function buildShopGroups(shopId: string, role: MemberShopSummary["role"]) {
  const base = `/shops/${shopId}`;
  const boothItems: NavItem[] = [
    { href: base, label: "Verify payments", shortLabel: "Verify", icon: CheckCheckIcon, exact: true },
    { href: `${base}/pickup`, label: "Hand out items", shortLabel: "Hand-out", icon: PackageCheckIcon },
    { href: `${base}/cash`, label: "Record cash order", shortLabel: "Cash sale", icon: BanknoteIcon },
    { href: `${base}/products`, label: "Products", shortLabel: "Products", icon: ShirtIcon },
    { href: `${base}/orders`, label: "Orders and exports", shortLabel: "Orders", icon: ClipboardListIcon },
    { href: `${base}/payments`, label: "Payment history", shortLabel: "Payments", icon: HistoryIcon },
  ];

  const ownerItems: NavItem[] =
    role === "owner"
      ? [
          { href: `${base}/profile`, label: "Shop profile", shortLabel: "Profile", icon: StoreIcon },
          { href: `${base}/accounts`, label: "Payment accounts", shortLabel: "Accounts", icon: WalletCardsIcon },
          { href: `${base}/members`, label: "Members", shortLabel: "Members", icon: UsersIcon },
        ]
      : [];

  return { boothItems, ownerItems };
}

function isActiveItem(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function NavList({
  title,
  items,
  pathname,
  onSelect,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
  onSelect?: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-3 text-xs font-medium text-muted-foreground">{title}</p>
      <ul className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActiveItem(pathname, item);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onSelect}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-10 items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground"
                    : "text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                )}
              >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ShopIdentity({ shop }: { shop: MemberShopSummary }) {
  return (
    <div className="flex items-center gap-3">
      <ShopAvatar name={shop.name} logoUrl={shop.logoUrl} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-sidebar-foreground">{shop.name}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">
            {shop.role === "owner" ? "Shop owner" : "Shop staff"}
          </span>
          {!shop.isActive && <Badge variant="warning">Deactivated</Badge>}
        </div>
      </div>
    </div>
  );
}

function ShopSidebar({ shop }: { shop: MemberShopSummary }) {
  const pathname = usePathname();
  const { boothItems, ownerItems } = buildShopGroups(shop.id, shop.role);

  return (
    <aside
      aria-label={`${shop.name} navigation`}
      className="hidden w-62 shrink-0 border-r border-sidebar-border bg-sidebar lg:block"
    >
      <div className="sticky top-14 flex max-h-[calc(100dvh-3.5rem)] flex-col gap-5 overflow-y-auto p-4">
        <ShopIdentity shop={shop} />
        <Separator className="bg-sidebar-border" />
        <nav className="space-y-5">
          <NavList title="Booth and sales" items={boothItems} pathname={pathname} />
          {ownerItems.length > 0 && (
            <>
              <Separator className="bg-sidebar-border" />
              <NavList title="Shop administration" items={ownerItems} pathname={pathname} />
            </>
          )}
        </nav>
      </div>
    </aside>
  );
}

function ShopMobileBar({ shop }: { shop: MemberShopSummary }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { boothItems, ownerItems } = buildShopGroups(shop.id, shop.role);

  return (
    <div className="sticky top-14 z-20 border-b border-sidebar-border bg-sidebar/95 backdrop-blur-sm lg:hidden">
      <div className="flex items-center justify-between gap-2 px-page-x pt-2.5 pb-1.5 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <ShopAvatar name={shop.name} logoUrl={shop.logoUrl} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">{shop.name}</p>
            <p className="text-xs text-muted-foreground">
              {shop.role === "owner" ? "Shop owner" : "Shop staff"}
              {!shop.isActive ? " · Deactivated" : ""}
            </p>
          </div>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            render={
              <Button variant="outline" size="lg" aria-label={`Open ${shop.name} menu`} />
            }
          >
            <MenuIcon aria-hidden />
            <span>Menu</span>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
            <SheetHeader className="border-b border-sidebar-border p-4 text-left">
              <SheetTitle>{shop.name}</SheetTitle>
              <SheetDescription>
                {shop.role === "owner" ? "Shop owner workspace" : "Shop staff workspace"}
              </SheetDescription>
            </SheetHeader>
            <nav aria-label={`${shop.name} mobile menu`} className="space-y-5 overflow-y-auto p-4">
              <NavList
                title="Booth and sales"
                items={boothItems}
                pathname={pathname}
                onSelect={() => setOpen(false)}
              />
              {ownerItems.length > 0 && (
                <>
                  <Separator className="bg-sidebar-border" />
                  <NavList
                    title="Shop administration"
                    items={ownerItems}
                    pathname={pathname}
                    onSelect={() => setOpen(false)}
                  />
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>

      <nav
        aria-label="Quick booth tasks"
        className="flex gap-1 overflow-x-auto px-page-x pb-2 sm:px-6"
      >
        {boothItems.map((item) => {
          const active = isActiveItem(pathname, item);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-9 shrink-0 items-center rounded-md px-3 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              {item.shortLabel}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export { ShopMobileBar, ShopSidebar };
