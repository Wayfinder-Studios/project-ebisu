import { notFound } from "next/navigation";
import { Alert } from "@/components/ui/alert";
import { ShopMobileBar, ShopSidebar } from "@/features/shops/components/shop-nav";
import { getShopForMember } from "@/features/shops/queries";
import { requireShopRole } from "@/server/auth";

export default async function ShopLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ shopId: string }>;
}) {
  const { shopId } = await params;
  const user = await requireShopRole(shopId, "staff");
  const shop = await getShopForMember(shopId, user.id);
  if (!shop) notFound();

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <ShopMobileBar shop={shop} />
      <ShopSidebar shop={shop} />
      <main id="main-content" className="min-w-0 flex-1">
        {!shop.isActive && (
          <div className="mx-auto max-w-wide px-page-x pt-6 sm:px-6">
            <Alert variant="warning" title="This shop is deactivated">
              Its products are hidden from the campus catalog, while existing orders and payment history remain available here.
            </Alert>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
