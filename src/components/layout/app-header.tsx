import Link from "next/link";
import { AccountMenu } from "@/components/layout/account-menu";
import { BuyerTopNav } from "@/components/layout/buyer-nav";
import { EbisuMark } from "@/components/layout/ebisu-mark";
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher";
import type { MemberShopSummary } from "@/features/shops/queries";

type AppHeaderProps = {
  user: { name: string; email: string; isAdmin: boolean };
  shops: MemberShopSummary[];
  invitationCount: number;
};

function AppHeader({ user, shops, invitationCount }: AppHeaderProps) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-30 h-14 border-b bg-background/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-wide items-center justify-between gap-3 px-page-x sm:px-6">
          <div className="flex min-w-0 items-center gap-5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-md py-1 text-lg font-semibold tracking-tight transition-opacity hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <EbisuMark />
              <span>Ebisu</span>
            </Link>
            <BuyerTopNav invitationCount={invitationCount} />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <WorkspaceSwitcher shops={shops} isAdmin={user.isAdmin} />
            <AccountMenu
              name={user.name}
              email={user.email}
              invitationCount={invitationCount}
            />
          </div>
        </div>
      </header>
    </>
  );
}

export { AppHeader };
