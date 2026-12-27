import { PGlite } from "@electric-sql/pglite";
import { eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

/** A fresh in-memory Postgres with every migration applied. For tests only. */
export async function createTestDb() {
  const client = new PGlite();
  // Supabase provides this table in real databases.
  await client.exec("create schema auth; create table auth.users (id uuid primary key)");
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "./drizzle" });

  let people = 0;
  let providers = 0;
  let variants = 0;
  let references = 0;
  return {
    db,
    async addUser(overrides: Partial<typeof schema.profiles.$inferInsert> = {}) {
      const id = overrides.id ?? crypto.randomUUID();
      await db.execute(sql`insert into auth.users values (${id})`);
      await db.insert(schema.profiles).values({ id, email: `user${++people}@example.com`, name: "Test User", ...overrides });
      return id;
    },
    async addShop(overrides: Partial<typeof schema.shops.$inferInsert> = {}) {
      const id = overrides.id ?? crypto.randomUUID();
      await db.insert(schema.shops).values({ id, slug: id, name: "Test Shop", ...overrides });
      return id;
    },
    async addMember(
      shopId: string,
      userId: string,
      role: typeof schema.shopMembers.$inferInsert["role"],
      overrides: Partial<typeof schema.shopMembers.$inferInsert> = {},
    ) {
      await db.insert(schema.shopMembers).values({
        shopId, userId, role, invitedBy: userId, acceptedAt: new Date(), ...overrides,
      });
    },
    async addProvider(overrides: Partial<typeof schema.paymentProviders.$inferInsert> = {}) {
      const n = ++providers;
      const [provider] = await db
        .insert(schema.paymentProviders)
        .values({ name: `Provider ${n}`, normalizedName: `provider${n}`, ...overrides })
        .returning();
      return provider.id;
    },
    async addPaymentAccount(
      shopId: string,
      overrides: Partial<typeof schema.paymentAccounts.$inferInsert> = {},
    ) {
      const providerId = overrides.providerId ?? await this.addProvider();
      const [account] = await db
        .insert(schema.paymentAccounts)
        .values({ shopId, providerId, accountName: "Org", accountNumber: "0900", ...overrides })
        .returning();
      return account;
    },
    async addProduct(shopId: string, overrides: Partial<typeof schema.products.$inferInsert> = {}) {
      const [product] = await db
        .insert(schema.products)
        .values({ shopId, name: "Test Product", status: "live", ...overrides })
        .returning();
      return product.id;
    },
    async addVariant(productId: string, overrides: Partial<typeof schema.productVariants.$inferInsert> = {}) {
      const [variant] = await db
        .insert(schema.productVariants)
        .values({ productId, size: `S${++variants}`, priceCentavos: 25000, stock: 5, ...overrides })
        .returning();
      return variant.id;
    },
    async addOrder(
      shopId: string,
      buyerId: string,
      options: {
        items?: ({ variantId: string } & Partial<Omit<typeof schema.orderItems.$inferInsert, "id" | "orderId" | "variantId">>)[];
        overrides?: Partial<typeof schema.orders.$inferInsert>;
      } = {},
    ) {
      const id = options.overrides?.id ?? crypto.randomUUID();
      const method = options.overrides?.method ?? "cash";
      const itemInputs = options.items ?? [];

      let resolvedItems: (typeof schema.orderItems.$inferInsert)[] = [];
      if (itemInputs.length > 0) {
        const rows = await db
          .select({ variant: schema.productVariants, product: schema.products })
          .from(schema.productVariants)
          .innerJoin(schema.products, eq(schema.products.id, schema.productVariants.productId))
          .where(inArray(schema.productVariants.id, itemInputs.map((item) => item.variantId)));
        const byVariant = new Map(rows.map((row) => [row.variant.id, row]));
        resolvedItems = itemInputs.map((item) => {
          const row = byVariant.get(item.variantId);
          if (!row) throw new Error(`Variant not found: ${item.variantId}`);
          const { variant, product } = row;
          return {
            orderId: id,
            productId: product.id,
            productName: product.name,
            variantLabel: [variant.size, variant.color].filter(Boolean).join(" / "),
            unitPriceCentavos: variant.priceCentavos,
            quantity: 1,
            ...item,
          };
        });
      }

      const totalCentavos = options.overrides?.totalCentavos
        ?? resolvedItems.reduce((sum, item) => sum + item.unitPriceCentavos * item.quantity, 0);

      let paymentFields: Partial<typeof schema.orders.$inferInsert> = {};
      if (method === "transfer") {
        const account = options.overrides?.paymentAccountId
          ? (await db.select().from(schema.paymentAccounts)
            .where(eq(schema.paymentAccounts.id, options.overrides.paymentAccountId)))[0]
          : await this.addPaymentAccount(shopId);
        if (!account) throw new Error(`Payment account not found: ${options.overrides?.paymentAccountId}`);
        const ref = `REF${++references}`;
        paymentFields = {
          status: "pending",
          paymentAccountId: account.id,
          providerId: account.providerId,
          paidToName: account.accountName,
          paidToNumber: account.accountNumber,
          reference: ref,
          referenceNormalized: ref,
          screenshotKey: "key",
        };
      }

      const status = options.overrides?.status ?? (method === "transfer" ? "pending" : "paid");
      const decisionFields = status === "paid"
        ? { decidedBy: options.overrides?.decidedBy ?? await this.addUser(), decidedAt: new Date() }
        : {};

      await db.insert(schema.orders).values({
        id,
        shopId,
        buyerId,
        pickupCode: id,
        status,
        method,
        totalCentavos,
        ...paymentFields,
        ...decisionFields,
        ...options.overrides,
      });

      if (resolvedItems.length > 0) {
        await db.insert(schema.orderItems).values(resolvedItems);
      }
      return id;
    },
  };
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;
