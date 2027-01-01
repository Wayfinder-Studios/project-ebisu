"use client";

import { CheckIcon, ChevronsUpDownIcon, ShieldCheckIcon, ShoppingBagIcon, StoreIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ShopAvatar } from "@/features/shops/components/shop-avatar";
import type { MemberShopSummary } from "@/features/shops/queries";

type WorkspaceSwitcherProps = {
  shops: MemberShopSummary[];
  isAdmin: boolean;
};

function roleLabel(role: MemberShopSummary["role"]) {
  return role === "owner" ? "Owner" : "Staff";
}

function WorkspaceSwitcher({ shops, isAdmin }: WorkspaceSwitcherProps) {
  const pathname = usePathname();
  if (shops.length === 0 && !isAdmin) return null;

  const shopMatch = pathname.startsWith("/shops/") ? pathname.split("/")[2] : null;
  const activeShop = shopMatch ? shops.find((shop) => shop.id === shopMatch) : undefined;
  const inAdmin = pathname.startsWith("/admin");
  const inBuyer = !activeShop && !inAdmin && !pathname.startsWith("/shops/");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            aria-label="Switch workspace"
            className="max-w-44 gap-2 px-2.5 sm:max-w-60"
          />
        }
      >
        {activeShop ? (
          <>
            <ShopAvatar name={activeShop.name} logoUrl={activeShop.logoUrl} size="sm" className="size-5" />
            <span className="truncate font-medium">{activeShop.name}</span>
          </>
        ) : inAdmin ? (
          <>
            <ShieldCheckIcon className="size-4 text-primary" aria-hidden />
            <span className="truncate font-medium">Admin</span>
          </>
        ) : (
          <>
            <StoreIcon className="size-4 text-muted-foreground" aria-hidden />
            <span className="truncate">{shops.length > 0 ? "Your shops" : "Admin"}</span>
          </>
        )}
        <ChevronsUpDownIcon className="ml-auto size-3.5 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Buying</DropdownMenuLabel>
          <DropdownMenuItem render={<Link href="/" />} className="gap-2.5 py-2">
            <ShoppingBagIcon className="size-4 text-muted-foreground" aria-hidden />
            <span className="flex-1 truncate">Browse catalog</span>
            {inBuyer && <CheckIcon className="size-4 text-primary" aria-hidden />}
          </DropdownMenuItem>
        </DropdownMenuGroup>

        {shops.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Your shops</DropdownMenuLabel>
              {shops.map((shop) => {
                const selected = activeShop?.id === shop.id;
                return (
                  <DropdownMenuItem
                    key={shop.id}
                    render={<Link href={`/shops/${shop.id}`} />}
                    className="gap-2.5 py-2"
                  >
                    <ShopAvatar name={shop.name} logoUrl={shop.logoUrl} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{shop.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {roleLabel(shop.role)}
                        {!shop.isActive ? " · Deactivated" : ""}
                      </span>
                    </span>
                    {selected && <CheckIcon className="size-4 text-primary" aria-hidden />}
                  </DropdownMenuItem>
                );
              })}
            </DropdownMenuGroup>
          </>
        )}

        {isAdmin && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Platform</DropdownMenuLabel>
              <DropdownMenuItem render={<Link href="/admin/shops" />} className="gap-2.5 py-2">
                <ShieldCheckIcon className="size-4 text-muted-foreground" aria-hidden />
                <span className="flex-1 truncate">Platform admin</span>
                {inAdmin && <CheckIcon className="size-4 text-primary" aria-hidden />}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export { WorkspaceSwitcher };
