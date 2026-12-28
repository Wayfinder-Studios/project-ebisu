import { and, eq, inArray, isNull } from "drizzle-orm";
import type { Db } from "./index";
import {
  orderItems,
  orders,
  paymentAccounts,
  paymentProviders,
  products,
  productVariants,
  profiles,
  shopMembers,
  shops,
  type CustomField,
  type CustomValue,
} from "./schema";

type SeedErrorCode = "production_blocked" | "missing_env" | "missing_auth_user" | "duplicate_account";

export class SeedError extends Error {
  constructor(readonly code: SeedErrorCode, message?: string) {
    super(message ?? code);
  }
}

export type SeedAccount = {
  id: string;
  email: string;
  name: string;
};

export type SeedAccounts = {
  admin1: SeedAccount;
  admin2: SeedAccount;
  buyer1: SeedAccount;
  buyer2: SeedAccount;
  shopAOwner: SeedAccount;
  shopAStaff: SeedAccount;
  shopBOwner: SeedAccount;
  shopBStaff: SeedAccount;
};

export type SeededShops = {
  shopAId: string;
  shopBId: string;
};

// Fixed v4-shaped UUIDs keep repeated runs idempotent without wiping dev data.
function seedUuid(group: number, index: number) {
  const g = group.toString(16).padStart(3, "0");
  const i = index.toString(16).padStart(12, "0");
  return `eb150000-0000-4000-8${g}-${i}`;
}

function normalizeReference(reference: string) {
  return reference.replace(/[\s\p{Dash}]/gu, "").toUpperCase();
}

function offsetDays(base: Date, days: number) {
  return new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
}

const PROVIDERS = [
  { name: "GCash", normalizedName: "gcash", isActive: true },
  { name: "Maya", normalizedName: "maya", isActive: true },
  { name: "BPI", normalizedName: "bpi", isActive: true },
  { name: "BDO", normalizedName: "bdo", isActive: true },
  { name: "LandBank", normalizedName: "landbank", isActive: true },
  { name: "UnionBank", normalizedName: "unionbank", isActive: true },
  { name: "GoTyme", normalizedName: "gotyme", isActive: true },
  { name: "Coins.ph", normalizedName: "coinsph", isActive: false },
] as const;

const SHOP_SPECS = [
  {
    key: "shopA" as const,
    id: seedUuid(1, 1),
    slug: "test-shop-a",
    name: "Test Shop A",
    description: "Sample VSU student organization merch shop (Shop A) for development testing.",
  },
  {
    key: "shopB" as const,
    id: seedUuid(1, 2),
    slug: "test-shop-b",
    name: "Test Shop B",
    description: "Sample VSU student organization merch shop (Shop B) for isolation testing.",
  },
];

type ProductSpec = {
  key: string;
  id: string;
  shop: "shopA" | "shopB";
  name: string;
  description: string;
  status: typeof products.$inferInsert["status"];
  deadlineDays?: number;
  preorderStatus?: typeof products.$inferInsert["preorderStatus"];
  moq?: number;
  customFields?: CustomField[];
  variants: {
    key: string;
    id: string;
    size: string | null;
    color: string | null;
    priceCentavos: number;
    stock: number | null;
    isActive?: boolean;
  }[];
};

const PRODUCT_SPECS: ProductSpec[] = [
  {
    key: "aTee",
    id: seedUuid(3, 1),
    shop: "shopA",
    name: "Classic Org Tee",
    description: "Combed cotton campus shirt in forest green with chest print.",
    status: "live",
    variants: [
      { key: "aTeeS", id: seedUuid(4, 1), size: "S", color: "Forest Green", priceCentavos: 35000, stock: 15 },
      { key: "aTeeM", id: seedUuid(4, 2), size: "M", color: "Forest Green", priceCentavos: 35000, stock: 12 },
      { key: "aTeeL", id: seedUuid(4, 3), size: "L", color: "Forest Green", priceCentavos: 38000, stock: 0 },
      { key: "aTeeXL", id: seedUuid(4, 4), size: "XL", color: "Forest Green", priceCentavos: 38000, stock: 6 },
      { key: "aTeeOld", id: seedUuid(4, 5), size: "XS", color: "Cream", priceCentavos: 35000, stock: 0, isActive: false },
    ],
  },
  {
    key: "aLanyard",
    id: seedUuid(3, 2),
    shop: "shopA",
    name: "Campus Lanyard",
    description: "Sublimated woven ID lanyard with metal clasp.",
    status: "live",
    variants: [
      { key: "aLanyardOne", id: seedUuid(4, 6), size: null, color: null, priceCentavos: 12000, stock: 40 },
    ],
  },
  {
    key: "aJersey",
    id: seedUuid(3, 3),
    shop: "shopA",
    name: "Intrams Jersey (Pre-order)",
    description: "Drifit organization jersey with optional custom back name and number.",
    status: "live",
    // Far deadline keeps open pre-orders buyable without rewriting existing rows.
    deadlineDays: 365,
    preorderStatus: "open",
    moq: 10,
    customFields: [
      { id: "jersey-name", label: "Jersey name", required: true },
      { id: "jersey-number", label: "Jersey number", required: false },
    ],
    variants: [
      { key: "aJerseyS", id: seedUuid(4, 7), size: "S", color: "Pine", priceCentavos: 55000, stock: null },
      { key: "aJerseyM", id: seedUuid(4, 8), size: "M", color: "Pine", priceCentavos: 55000, stock: null },
      { key: "aJerseyL", id: seedUuid(4, 9), size: "L", color: "Pine", priceCentavos: 58000, stock: null },
    ],
  },
  {
    key: "aWindbreaker",
    id: seedUuid(3, 4),
    shop: "shopA",
    name: "Varsity Windbreaker (Pre-order)",
    description: "Water-resistant org jacket currently in supplier production.",
    status: "closed",
    deadlineDays: -10,
    preorderStatus: "proceeding",
    moq: 5,
    customFields: [{ id: "initials", label: "Sleeve initials", required: false }],
    variants: [
      { key: "aWindM", id: seedUuid(4, 10), size: "M", color: "Navy", priceCentavos: 85000, stock: null },
      { key: "aWindL", id: seedUuid(4, 11), size: "L", color: "Navy", priceCentavos: 85000, stock: null },
    ],
  },
  {
    key: "aHoodie",
    id: seedUuid(3, 5),
    shop: "shopA",
    name: "Org Hoodie Batch 1 (Pre-order)",
    description: "Heavyweight pullover hoodie ready for booth claiming.",
    status: "closed",
    deadlineDays: -21,
    preorderStatus: "ready",
    moq: 5,
    variants: [
      { key: "aHoodieM", id: seedUuid(4, 12), size: "M", color: "Charcoal", priceCentavos: 75000, stock: null },
      { key: "aHoodieL", id: seedUuid(4, 13), size: "L", color: "Charcoal", priceCentavos: 75000, stock: null },
    ],
  },
  {
    key: "aBucketHat",
    id: seedUuid(3, 6),
    shop: "shopA",
    name: "Limited Bucket Hat (Pre-order)",
    description: "Cancelled pre-order batch that did not reach target MOQ.",
    status: "closed",
    deadlineDays: -7,
    preorderStatus: "cancelled",
    moq: 15,
    variants: [
      { key: "aBucketOne", id: seedUuid(4, 14), size: "One Size", color: "Sand", priceCentavos: 28000, stock: null },
    ],
  },
  {
    key: "aTote",
    id: seedUuid(3, 7),
    shop: "shopA",
    name: "Upcoming Canvas Tote",
    description: "Draft product preparing for next semester's release.",
    status: "draft",
    variants: [
      { key: "aToteNatural", id: seedUuid(4, 15), size: null, color: "Natural", priceCentavos: 22000, stock: 25 },
    ],
  },
  {
    key: "aPin",
    id: seedUuid(3, 8),
    shop: "shopA",
    name: "2025 Foundation Pin",
    description: "Archived commemorative enamel pin from last year's week.",
    status: "archived",
    variants: [
      { key: "aPinOne", id: seedUuid(4, 16), size: null, color: null, priceCentavos: 8000, stock: 0 },
    ],
  },
  {
    key: "bPolo",
    id: seedUuid(3, 9),
    shop: "shopB",
    name: "Department Polo Shirt",
    description: "Embroidered collared polo shirt in maroon.",
    status: "live",
    variants: [
      { key: "bPoloS", id: seedUuid(4, 17), size: "S", color: "Maroon", priceCentavos: 42000, stock: 10 },
      { key: "bPoloM", id: seedUuid(4, 18), size: "M", color: "Maroon", priceCentavos: 42000, stock: 8 },
      { key: "bPoloL", id: seedUuid(4, 19), size: "L", color: "Maroon", priceCentavos: 45000, stock: 0 },
    ],
  },
  {
    key: "bStickers",
    id: seedUuid(3, 10),
    shop: "shopB",
    name: "Campus Sticker Pack",
    description: "Set of five waterproof vinyl stickers.",
    status: "live",
    variants: [
      { key: "bStickersOne", id: seedUuid(4, 20), size: null, color: null, priceCentavos: 9000, stock: 50 },
    ],
  },
  {
    key: "bJacket",
    id: seedUuid(3, 11),
    shop: "shopB",
    name: "Department Jacket (Pre-order)",
    description: "Zip-up department jacket with embroidered ID tag.",
    status: "live",
    deadlineDays: 365,
    preorderStatus: "open",
    moq: 8,
    customFields: [{ id: "student-id", label: "Student ID", required: true }],
    variants: [
      { key: "bJacketM", id: seedUuid(4, 21), size: "M", color: "Slate", priceCentavos: 95000, stock: null },
      { key: "bJacketL", id: seedUuid(4, 22), size: "L", color: "Slate", priceCentavos: 95000, stock: null },
    ],
  },
  {
    key: "bMug",
    id: seedUuid(3, 12),
    shop: "shopB",
    name: "Draft Ceramic Mug",
    description: "Unpublished mug prototype.",
    status: "draft",
    variants: [
      { key: "bMugWhite", id: seedUuid(4, 23), size: null, color: "White", priceCentavos: 18000, stock: 20 },
    ],
  },
];

type PaymentAccountKey =
  | "shopAGcash"
  | "shopAMaya"
  | "shopABpi"
  | "shopAArchivedGcash"
  | "shopBGcash"
  | "shopBBdo"
  | "shopBLegacyCoins";

type ActorKey = keyof SeedAccounts;

type OrderItemSpec = {
  id: string;
  variantKey: string;
  quantity: number;
  customValues?: CustomValue[];
  pickedUpDays?: number;
  pickedUpBy?: ActorKey;
  refundDueDays?: number;
  refundedDays?: number;
  refundedBy?: ActorKey;
  refundNote?: string;
};

type OrderSpec = {
  index: number;
  id: string;
  shop: "shopA" | "shopB";
  buyer: "buyer1" | "buyer2";
  pickupCode: string;
  status: typeof orders.$inferInsert["status"];
  method: typeof orders.$inferInsert["method"];
  accountKey?: PaymentAccountKey;
  reference?: string;
  decidedBy?: ActorKey;
  createdDays: number;
  decidedDays?: number;
  rejectReason?: string;
  items: OrderItemSpec[];
};

const ORDER_SPECS: OrderSpec[] = [
  {
    index: 1,
    id: seedUuid(5, 1),
    shop: "shopA",
    buyer: "buyer1",
    pickupCode: "EB2A3B4C",
    status: "pending",
    method: "transfer",
    accountKey: "shopAGcash",
    reference: "GCASH-2026-0001",
    createdDays: -1,
    items: [
      { id: seedUuid(6, 1), variantKey: "aTeeM", quantity: 1 },
      {
        id: seedUuid(6, 2),
        variantKey: "aJerseyM",
        quantity: 1,
        customValues: [
          { label: "Jersey name", value: "SANTOS" },
          { label: "Jersey number", value: "07" },
        ],
      },
    ],
  },
  {
    index: 2,
    id: seedUuid(5, 2),
    shop: "shopA",
    buyer: "buyer2",
    pickupCode: "EB2D5E6F",
    status: "pending",
    method: "transfer",
    accountKey: "shopAMaya",
    reference: "MAYA-2026-0002",
    createdDays: -9,
    items: [
      // Includes a cancelled pre-order line to exercise verify -> refund due.
      { id: seedUuid(6, 3), variantKey: "aBucketOne", quantity: 1 },
      { id: seedUuid(6, 4), variantKey: "aLanyardOne", quantity: 2 },
    ],
  },
  {
    index: 3,
    id: seedUuid(5, 3),
    shop: "shopA",
    buyer: "buyer1",
    pickupCode: "EB2G7H8J",
    status: "paid",
    method: "transfer",
    accountKey: "shopAGcash",
    reference: "GCASH-2026-0003",
    decidedBy: "shopAStaff",
    createdDays: -23,
    decidedDays: -22,
    items: [
      {
        id: seedUuid(6, 5),
        variantKey: "aJerseyS",
        quantity: 2,
        customValues: [{ label: "Jersey name", value: "REYES" }],
      },
      { id: seedUuid(6, 6), variantKey: "aHoodieM", quantity: 1 },
    ],
  },
  {
    index: 4,
    id: seedUuid(5, 4),
    shop: "shopA",
    buyer: "buyer2",
    pickupCode: "EB2K9M2N",
    status: "paid",
    method: "transfer",
    accountKey: "shopABpi",
    reference: "BPI-2026-0004",
    decidedBy: "shopAOwner",
    createdDays: -8,
    decidedDays: -8,
    items: [
      {
        id: seedUuid(6, 7),
        variantKey: "aTeeS",
        quantity: 1,
        pickedUpDays: -6,
        pickedUpBy: "shopAStaff",
      },
      {
        id: seedUuid(6, 8),
        variantKey: "aBucketOne",
        quantity: 1,
        refundDueDays: -7,
      },
    ],
  },
  {
    index: 5,
    id: seedUuid(5, 5),
    shop: "shopA",
    buyer: "buyer1",
    pickupCode: "EB2P3Q4R",
    status: "paid",
    method: "transfer",
    accountKey: "shopAArchivedGcash",
    reference: "GCASH-2026-0005",
    decidedBy: "shopAOwner",
    createdDays: -15,
    decidedDays: -14,
    items: [
      {
        id: seedUuid(6, 9),
        variantKey: "aBucketOne",
        quantity: 2,
        refundDueDays: -7,
        refundedDays: -5,
        refundedBy: "shopAOwner",
        refundNote: "Returned via GCash at the org booth",
      },
    ],
  },
  {
    index: 6,
    id: seedUuid(5, 6),
    shop: "shopA",
    buyer: "buyer1",
    pickupCode: "EB2S5T6U",
    status: "paid",
    method: "cash",
    decidedBy: "shopAStaff",
    createdDays: -18,
    decidedDays: -18,
    items: [
      {
        id: seedUuid(6, 10),
        variantKey: "aPinOne",
        quantity: 2,
        pickedUpDays: -18,
        pickedUpBy: "shopAStaff",
      },
      {
        id: seedUuid(6, 11),
        variantKey: "aLanyardOne",
        quantity: 1,
        pickedUpDays: -18,
        pickedUpBy: "shopAStaff",
      },
    ],
  },
  {
    index: 7,
    id: seedUuid(5, 7),
    shop: "shopA",
    buyer: "buyer2",
    pickupCode: "EB2V7W8X",
    status: "paid",
    method: "cash",
    decidedBy: "shopAOwner",
    createdDays: -24,
    decidedDays: -24,
    items: [
      {
        id: seedUuid(6, 12),
        variantKey: "aWindL",
        quantity: 2,
        customValues: [{ label: "Sleeve initials", value: "M.C." }],
      },
      { id: seedUuid(6, 13), variantKey: "aHoodieL", quantity: 1 },
    ],
  },
  {
    index: 8,
    id: seedUuid(5, 8),
    shop: "shopA",
    buyer: "buyer2",
    pickupCode: "EB2Y9Z2A",
    status: "rejected",
    method: "transfer",
    accountKey: "shopAGcash",
    reference: "GCASH-2026-0008",
    decidedBy: "shopAStaff",
    createdDays: -6,
    decidedDays: -5,
    rejectReason: "Transfer reference did not match the uploaded receipt.",
    items: [{ id: seedUuid(6, 14), variantKey: "aTeeXL", quantity: 1 }],
  },
  {
    index: 9,
    id: seedUuid(5, 9),
    shop: "shopA",
    buyer: "buyer1",
    pickupCode: "EB3B4C5D",
    status: "cancelled",
    method: "transfer",
    accountKey: "shopAMaya",
    reference: "MAYA-2026-0009",
    decidedBy: "shopAOwner",
    createdDays: -5,
    decidedDays: -4,
    items: [{ id: seedUuid(6, 15), variantKey: "aTeeS", quantity: 1 }],
  },
  {
    index: 10,
    id: seedUuid(5, 10),
    shop: "shopB",
    buyer: "buyer1",
    pickupCode: "EB3E6F7G",
    status: "pending",
    method: "transfer",
    accountKey: "shopBGcash",
    reference: "GCASH-2026-0010",
    createdDays: -1,
    items: [
      {
        id: seedUuid(6, 16),
        variantKey: "bJacketM",
        quantity: 1,
        customValues: [{ label: "Student ID", value: "00-0-00000" }],
      },
    ],
  },
  {
    index: 11,
    id: seedUuid(5, 11),
    shop: "shopB",
    buyer: "buyer2",
    pickupCode: "EB3H8J9K",
    status: "paid",
    method: "transfer",
    accountKey: "shopBBdo",
    reference: "BDO-2026-0011",
    decidedBy: "shopBOwner",
    createdDays: -3,
    decidedDays: -3,
    items: [
      { id: seedUuid(6, 17), variantKey: "bPoloM", quantity: 2 },
      {
        id: seedUuid(6, 18),
        variantKey: "bJacketL",
        quantity: 1,
        customValues: [{ label: "Student ID", value: "00-0-00001" }],
      },
    ],
  },
  {
    index: 12,
    id: seedUuid(5, 12),
    shop: "shopB",
    buyer: "buyer2",
    pickupCode: "EB3M2N3P",
    status: "paid",
    method: "cash",
    decidedBy: "shopBStaff",
    createdDays: -9,
    decidedDays: -9,
    items: [
      {
        id: seedUuid(6, 19),
        variantKey: "bStickersOne",
        quantity: 3,
        pickedUpDays: -9,
        pickedUpBy: "shopBStaff",
      },
    ],
  },
];

/** Call only for development or test databases; never wipes existing rows. */
export async function seedSampleData(db: Db, accounts: SeedAccounts, now = new Date()): Promise<SeededShops> {
  const accountList = [
    { ...accounts.admin1, isAdmin: true },
    { ...accounts.admin2, isAdmin: true },
    { ...accounts.buyer1, isAdmin: false },
    { ...accounts.buyer2, isAdmin: false },
    { ...accounts.shopAOwner, isAdmin: false },
    { ...accounts.shopAStaff, isAdmin: false },
    { ...accounts.shopBOwner, isAdmin: false },
    { ...accounts.shopBStaff, isAdmin: false },
  ];

  const uniqueIds = new Set(accountList.map((account) => account.id));
  const uniqueEmails = new Set(accountList.map((account) => account.email.trim().toLowerCase()));
  if (uniqueIds.size !== accountList.length || uniqueEmails.size !== accountList.length) {
    throw new SeedError("duplicate_account", "Each test role requires a distinct account.");
  }

  return db.transaction(async (tx) => {
    for (const account of accountList) {
      const email = account.email.trim().toLowerCase();
      if (account.isAdmin) {
        // Ensure admin accounts remain admins even if they already signed in once.
        await tx.insert(profiles).values({
          id: account.id,
          email,
          name: account.name,
          isAdmin: true,
        }).onConflictDoUpdate({ target: profiles.id, set: { isAdmin: true } });
      } else {
        await tx.insert(profiles).values({
          id: account.id,
          email,
          name: account.name,
          isAdmin: false,
        }).onConflictDoNothing({ target: profiles.id });
      }
    }

    await tx.insert(shops).values(
      SHOP_SPECS.map(({ id, slug, name, description }) => ({ id, slug, name, description, isActive: true })),
    ).onConflictDoNothing({ target: shops.slug });

    // Resolve actual IDs so pre-existing test-shop-a / test-shop-b rows keep their IDs.
    const existingShops = await tx.select({ id: shops.id, slug: shops.slug }).from(shops)
      .where(inArray(shops.slug, SHOP_SPECS.map((shop) => shop.slug)));
    const shopIdByKey = {
      shopA: existingShops.find((shop) => shop.slug === "test-shop-a")!.id,
      shopB: existingShops.find((shop) => shop.slug === "test-shop-b")!.id,
    };

    for (const spec of SHOP_SPECS) {
      await tx.update(shops).set({ description: spec.description })
        .where(and(eq(shops.slug, spec.slug), isNull(shops.description)));
    }

    const memberRows: (typeof shopMembers.$inferInsert)[] = [
      {
        shopId: shopIdByKey.shopA,
        userId: accounts.shopAOwner.id,
        role: "owner",
        invitedBy: accounts.admin1.id,
        invitedAt: offsetDays(now, -35),
        acceptedAt: offsetDays(now, -35),
      },
      {
        shopId: shopIdByKey.shopA,
        userId: accounts.shopAStaff.id,
        role: "staff",
        invitedBy: accounts.shopAOwner.id,
        invitedAt: offsetDays(now, -34),
        acceptedAt: offsetDays(now, -34),
      },
      {
        shopId: shopIdByKey.shopB,
        userId: accounts.shopBOwner.id,
        role: "owner",
        invitedBy: accounts.admin2.id,
        invitedAt: offsetDays(now, -35),
        acceptedAt: offsetDays(now, -35),
      },
      {
        shopId: shopIdByKey.shopB,
        userId: accounts.shopBStaff.id,
        role: "staff",
        invitedBy: accounts.shopBOwner.id,
        invitedAt: offsetDays(now, -34),
        acceptedAt: offsetDays(now, -34),
      },
    ];
    await tx.insert(shopMembers).values(memberRows)
      .onConflictDoNothing({ target: [shopMembers.shopId, shopMembers.userId] });

    await tx.insert(paymentProviders).values([...PROVIDERS])
      .onConflictDoNothing({ target: paymentProviders.normalizedName });
    const savedProviders = await tx.select().from(paymentProviders)
      .where(inArray(paymentProviders.normalizedName, PROVIDERS.map((provider) => provider.normalizedName)));
    const providerId = new Map(savedProviders.map((provider) => [provider.normalizedName, provider.id]));

    const accountSpecs: Record<PaymentAccountKey, typeof paymentAccounts.$inferInsert> = {
      shopAGcash: {
        id: seedUuid(2, 1),
        shopId: shopIdByKey.shopA,
        providerId: providerId.get("gcash")!,
        accountName: "Test Shop A - GCash",
        accountNumber: "0917 000 0101",
        createdAt: offsetDays(now, -30),
      },
      shopAMaya: {
        id: seedUuid(2, 2),
        shopId: shopIdByKey.shopA,
        providerId: providerId.get("maya")!,
        accountName: "Test Shop A - Maya",
        accountNumber: "0918 000 0102",
        createdAt: offsetDays(now, -30),
      },
      shopABpi: {
        id: seedUuid(2, 3),
        shopId: shopIdByKey.shopA,
        providerId: providerId.get("bpi")!,
        accountName: "Test Shop A - BPI",
        accountNumber: "0012-3456-78",
        createdAt: offsetDays(now, -30),
      },
      shopAArchivedGcash: {
        id: seedUuid(2, 4),
        shopId: shopIdByKey.shopA,
        providerId: providerId.get("gcash")!,
        accountName: "Test Shop A - Old GCash",
        accountNumber: "0917 000 0199",
        // Archived after order 5 was paid so payment history reflects a real timeline.
        archivedAt: offsetDays(now, -10),
        createdAt: offsetDays(now, -30),
      },
      shopBGcash: {
        id: seedUuid(2, 5),
        shopId: shopIdByKey.shopB,
        providerId: providerId.get("gcash")!,
        accountName: "Test Shop B - GCash",
        accountNumber: "0917 000 0201",
        createdAt: offsetDays(now, -30),
      },
      shopBBdo: {
        id: seedUuid(2, 6),
        shopId: shopIdByKey.shopB,
        providerId: providerId.get("bdo")!,
        accountName: "Test Shop B - BDO",
        accountNumber: "0045-6789-01",
        createdAt: offsetDays(now, -30),
      },
      shopBLegacyCoins: {
        id: seedUuid(2, 7),
        shopId: shopIdByKey.shopB,
        providerId: providerId.get("coinsph")!,
        accountName: "Test Shop B - Legacy Coins.ph",
        accountNumber: "0919 000 0203",
        createdAt: offsetDays(now, -30),
      },
    };
    const paymentAccountRows = Object.values(accountSpecs);
    await tx.insert(paymentAccounts).values(paymentAccountRows)
      .onConflictDoNothing({ target: paymentAccounts.id });

    const productRows: (typeof products.$inferInsert)[] = [];
    const variantRows: (typeof productVariants.$inferInsert)[] = [];
    const variantLookup = new Map<string, {
      id: string;
      productId: string;
      productName: string;
      variantLabel: string;
      priceCentavos: number;
    }>();

    for (const product of PRODUCT_SPECS) {
      productRows.push({
        id: product.id,
        shopId: shopIdByKey[product.shop],
        name: product.name,
        description: product.description,
        imageKeys: [],
        status: product.status,
        deadlineAt: product.deadlineDays !== undefined ? offsetDays(now, product.deadlineDays) : null,
        preorderStatus: product.preorderStatus ?? null,
        moq: product.moq ?? null,
        customFields: product.customFields ?? [],
        createdAt: offsetDays(now, -30),
      });
      for (const variant of product.variants) {
        variantRows.push({
          id: variant.id,
          productId: product.id,
          size: variant.size,
          color: variant.color,
          priceCentavos: variant.priceCentavos,
          stock: variant.stock,
          isActive: variant.isActive ?? true,
        });
        variantLookup.set(variant.key, {
          id: variant.id,
          productId: product.id,
          productName: product.name,
          variantLabel: [variant.size, variant.color].filter(Boolean).join(" / "),
          priceCentavos: variant.priceCentavos,
        });
      }
    }

    await tx.insert(products).values(productRows).onConflictDoNothing({ target: products.id });
    await tx.insert(productVariants).values(variantRows).onConflictDoNothing({ target: productVariants.id });

    const orderRows: (typeof orders.$inferInsert)[] = [];
    const orderItemRows: (typeof orderItems.$inferInsert)[] = [];

    for (const spec of ORDER_SPECS) {
      const shopId = shopIdByKey[spec.shop];
      const buyerId = accounts[spec.buyer].id;
      const items = spec.items.map((item): typeof orderItems.$inferInsert => {
        const variant = variantLookup.get(item.variantKey)!;
        return {
          id: item.id,
          orderId: spec.id,
          variantId: variant.id,
          productId: variant.productId,
          productName: variant.productName,
          variantLabel: variant.variantLabel,
          unitPriceCentavos: variant.priceCentavos,
          quantity: item.quantity,
          customValues: item.customValues ?? [],
          pickedUpAt: item.pickedUpDays !== undefined ? offsetDays(now, item.pickedUpDays) : null,
          pickedUpBy: item.pickedUpBy ? accounts[item.pickedUpBy].id : null,
          refundDueAt: item.refundDueDays !== undefined ? offsetDays(now, item.refundDueDays) : null,
          refundedAt: item.refundedDays !== undefined ? offsetDays(now, item.refundedDays) : null,
          refundedBy: item.refundedBy ? accounts[item.refundedBy].id : null,
          refundNote: item.refundNote ?? null,
        };
      });

      const totalCentavos = items.reduce((sum, item) => sum + item.unitPriceCentavos * item.quantity, 0);
      const transferFields = spec.method === "transfer"
        ? (() => {
            const account = accountSpecs[spec.accountKey!];
            return {
              paymentAccountId: account.id!,
              providerId: account.providerId,
              paidToName: account.accountName,
              paidToNumber: account.accountNumber,
              reference: spec.reference!,
              referenceNormalized: normalizeReference(spec.reference!),
              screenshotKey: `payment/${shopId}/${buyerId}/${seedUuid(7, spec.index)}.png`,
            };
          })()
        : {
            paymentAccountId: null,
            providerId: null,
            paidToName: null,
            paidToNumber: null,
            reference: null,
            referenceNormalized: null,
            screenshotKey: null,
          };

      orderRows.push({
        id: spec.id,
        shopId,
        buyerId,
        pickupCode: spec.pickupCode,
        status: spec.status,
        method: spec.method,
        totalCentavos,
        ...transferFields,
        decidedBy: spec.decidedBy ? accounts[spec.decidedBy].id : null,
        decidedAt: spec.decidedDays !== undefined ? offsetDays(now, spec.decidedDays) : null,
        rejectReason: spec.rejectReason ?? null,
        createdAt: offsetDays(now, spec.createdDays),
      });
      orderItemRows.push(...items);
    }

    await tx.insert(orders).values(orderRows).onConflictDoNothing({ target: orders.id });
    await tx.insert(orderItems).values(orderItemRows).onConflictDoNothing({ target: orderItems.id });

    return { shopAId: shopIdByKey.shopA, shopBId: shopIdByKey.shopB };
  });
}
