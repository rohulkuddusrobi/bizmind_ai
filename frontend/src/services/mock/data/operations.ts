import { ApiError } from "@/lib/api-error";

import { GREEN_BASKET_ID, NOVA_THREADS_ID } from "./businesses";

/**
 * Deterministic product/category fixtures used by the preview dashboard.
 * They are intentionally shaped like the future API entities so later module
 * mocks can build on the same records.
 */
export interface MockCategorySeed {
  id: string;
  name: string;
  description: string;
}

export interface MockProductSeed {
  id: string;
  name: string;
  sku: string;
  category_id: string;
  purchase_price: number;
  selling_price: number;
  current_stock: number;
  low_stock_threshold: number;
  description: string;
  /** Typical units sold per week — drives the seeded sales charts. */
  weekly_units: number;
}

export interface MockOperationsSeed {
  business_id: string;
  invoice_prefix: string;
  /** Used to derive daily order counts from revenue. */
  avg_order_value: number;
  /** Share of daily revenue consumed by operating expenses. */
  expense_ratio: number;
  /** Shifts the deterministic wave so each business has its own pattern. */
  trend_offset: number;
  customers: string[];
  categories: MockCategorySeed[];
  products: MockProductSeed[];
}

const NOVA_SEED: MockOperationsSeed = {
  business_id: NOVA_THREADS_ID,
  invoice_prefix: "NT",
  avg_order_value: 1850,
  expense_ratio: 0.61,
  trend_offset: 3,
  customers: [
    "Tanvir Ahmed",
    "Sadia Rahman",
    "Walk-in customer",
    "Mehedi Hasan",
    "Farzana Akter",
    "Rafiq Islam",
  ],
  categories: [
    {
      id: "d1000000-0000-4000-8000-000000000001",
      name: "Panjabi & Kurta",
      description: "Festive and everyday panjabi, kurta and traditional sets.",
    },
    {
      id: "d1000000-0000-4000-8000-000000000002",
      name: "Shirts & Tops",
      description: "Casual, linen and formal shirts for everyday wear.",
    },
    {
      id: "d1000000-0000-4000-8000-000000000003",
      name: "Outerwear",
      description: "Jackets and layers for the winter season.",
    },
    {
      id: "d1000000-0000-4000-8000-000000000004",
      name: "Women's Fashion",
      description: "Kurti, salwar kameez and contemporary ethnic wear.",
    },
    {
      id: "d1000000-0000-4000-8000-000000000005",
      name: "Accessories",
      description: "Wallets, bags and finishing touches.",
    },
  ],
  products: [
    {
      id: "a1000000-0000-4000-8000-000000000001",
      name: "Premium Cotton Panjabi",
      sku: "NT-PAN-001",
      category_id: "d1000000-0000-4000-8000-000000000001",
      purchase_price: 1250,
      selling_price: 2150,
      current_stock: 34,
      low_stock_threshold: 8,
      description: "Soft breathable cotton panjabi with a mandarin collar.",
      weekly_units: 42,
    },
    {
      id: "a1000000-0000-4000-8000-000000000002",
      name: "Embroidered Eid Panjabi",
      sku: "NT-PAN-002",
      category_id: "d1000000-0000-4000-8000-000000000001",
      purchase_price: 1650,
      selling_price: 2790,
      current_stock: 6,
      low_stock_threshold: 8,
      description: "Limited festive panjabi with tonal chest embroidery.",
      weekly_units: 28,
    },
    {
      id: "a1000000-0000-4000-8000-000000000003",
      name: "Linen Casual Shirt",
      sku: "NT-SHT-001",
      category_id: "d1000000-0000-4000-8000-000000000002",
      purchase_price: 880,
      selling_price: 1590,
      current_stock: 41,
      low_stock_threshold: 10,
      description: "Relaxed-fit linen blend shirt for daily wear.",
      weekly_units: 36,
    },
    {
      id: "a1000000-0000-4000-8000-000000000004",
      name: "Oxford Formal Shirt",
      sku: "NT-SHT-002",
      category_id: "d1000000-0000-4000-8000-000000000002",
      purchase_price: 1050,
      selling_price: 1890,
      current_stock: 0,
      low_stock_threshold: 10,
      description: "Wrinkle-resistant Oxford shirt with a structured collar.",
      weekly_units: 15,
    },
    {
      id: "a1000000-0000-4000-8000-000000000005",
      name: "Denim Jacket",
      sku: "NT-OUT-001",
      category_id: "d1000000-0000-4000-8000-000000000003",
      purchase_price: 2100,
      selling_price: 3690,
      current_stock: 12,
      low_stock_threshold: 6,
      description: "Mid-wash denim jacket with brushed metal buttons.",
      weekly_units: 14,
    },
    {
      id: "a1000000-0000-4000-8000-000000000006",
      name: "Puffer Winter Jacket",
      sku: "NT-OUT-002",
      category_id: "d1000000-0000-4000-8000-000000000003",
      purchase_price: 2950,
      selling_price: 4990,
      current_stock: 4,
      low_stock_threshold: 6,
      description: "Lightweight puffer jacket with water-repellent shell.",
      weekly_units: 9,
    },
    {
      id: "a1000000-0000-4000-8000-000000000007",
      name: "Printed Georgette Kurti",
      sku: "NT-WMN-001",
      category_id: "d1000000-0000-4000-8000-000000000004",
      purchase_price: 950,
      selling_price: 1790,
      current_stock: 27,
      low_stock_threshold: 8,
      description: "Flowy georgette kurti with a hand-block inspired print.",
      weekly_units: 38,
    },
    {
      id: "a1000000-0000-4000-8000-000000000008",
      name: "Three-Piece Salwar Kameez",
      sku: "NT-WMN-002",
      category_id: "d1000000-0000-4000-8000-000000000004",
      purchase_price: 1850,
      selling_price: 3290,
      current_stock: 9,
      low_stock_threshold: 8,
      description: "Ready-to-wear three-piece set with matching dupatta.",
      weekly_units: 17,
    },
    {
      id: "a1000000-0000-4000-8000-000000000009",
      name: "Leather Wallet",
      sku: "NT-ACC-001",
      category_id: "d1000000-0000-4000-8000-000000000005",
      purchase_price: 520,
      selling_price: 1090,
      current_stock: 22,
      low_stock_threshold: 10,
      description: "Compact bi-fold wallet in full-grain leather.",
      weekly_units: 21,
    },
    {
      id: "a1000000-0000-4000-8000-000000000010",
      name: "Canvas Tote Bag",
      sku: "NT-ACC-002",
      category_id: "d1000000-0000-4000-8000-000000000005",
      purchase_price: 310,
      selling_price: 690,
      current_stock: 3,
      low_stock_threshold: 12,
      description: "Heavy-duty canvas tote with an inner zip pocket.",
      weekly_units: 25,
    },
  ],
};

const GREEN_BASKET_SEED: MockOperationsSeed = {
  business_id: GREEN_BASKET_ID,
  invoice_prefix: "GB",
  avg_order_value: 520,
  expense_ratio: 0.84,
  trend_offset: 11,
  customers: [
    "Walk-in customer",
    "Ayesha Siddiqua",
    "Kamal Hossain",
    "Walk-in customer",
    "Shamima Nasrin",
    "Walk-in customer",
  ],
  categories: [
    {
      id: "d2000000-0000-4000-8000-000000000001",
      name: "Staples & Rice",
      description: "Rice, flour and everyday pantry staples.",
    },
    {
      id: "d2000000-0000-4000-8000-000000000002",
      name: "Cooking Essentials",
      description: "Oil, sugar, lentils and spices.",
    },
    {
      id: "d2000000-0000-4000-8000-000000000003",
      name: "Beverages",
      description: "Tea, cold drinks and juices.",
    },
    {
      id: "d2000000-0000-4000-8000-000000000004",
      name: "Snacks & Biscuits",
      description: "Everyday snacks and family packs.",
    },
    {
      id: "d2000000-0000-4000-8000-000000000005",
      name: "Dairy & Eggs",
      description: "Milk, eggs and chilled daily essentials.",
    },
  ],
  products: [
    {
      id: "a2000000-0000-4000-8000-000000000001",
      name: "Miniket Rice 5kg",
      sku: "GB-RIC-001",
      category_id: "d2000000-0000-4000-8000-000000000001",
      purchase_price: 520,
      selling_price: 610,
      current_stock: 64,
      low_stock_threshold: 20,
      description: "Popular aromatic miniket rice, 5 kg bag.",
      weekly_units: 55,
    },
    {
      id: "a2000000-0000-4000-8000-000000000002",
      name: "Basmati Rice 1kg",
      sku: "GB-RIC-002",
      category_id: "d2000000-0000-4000-8000-000000000001",
      purchase_price: 210,
      selling_price: 265,
      current_stock: 38,
      low_stock_threshold: 15,
      description: "Long-grain basmati rice for special meals.",
      weekly_units: 34,
    },
    {
      id: "a2000000-0000-4000-8000-000000000003",
      name: "Soybean Oil 1L",
      sku: "GB-OIL-001",
      category_id: "d2000000-0000-4000-8000-000000000002",
      purchase_price: 158,
      selling_price: 178,
      current_stock: 12,
      low_stock_threshold: 18,
      description: "Refined soybean oil, 1 litre bottle.",
      weekly_units: 60,
    },
    {
      id: "a2000000-0000-4000-8000-000000000004",
      name: "Sugar 1kg",
      sku: "GB-SUG-001",
      category_id: "d2000000-0000-4000-8000-000000000002",
      purchase_price: 118,
      selling_price: 135,
      current_stock: 90,
      low_stock_threshold: 25,
      description: "Fine grain white sugar, 1 kg pack.",
      weekly_units: 48,
    },
    {
      id: "a2000000-0000-4000-8000-000000000005",
      name: "Red Lentil (Masoor Dal) 1kg",
      sku: "GB-DAL-001",
      category_id: "d2000000-0000-4000-8000-000000000002",
      purchase_price: 128,
      selling_price: 155,
      current_stock: 8,
      low_stock_threshold: 15,
      description: "Cleaned and sorted red lentils, 1 kg pack.",
      weekly_units: 44,
    },
    {
      id: "a2000000-0000-4000-8000-000000000006",
      name: "Tea Leaves 500g",
      sku: "GB-TEA-001",
      category_id: "d2000000-0000-4000-8000-000000000003",
      purchase_price: 270,
      selling_price: 325,
      current_stock: 26,
      low_stock_threshold: 10,
      description: "Strong CTC tea leaves for morning brew.",
      weekly_units: 30,
    },
    {
      id: "a2000000-0000-4000-8000-000000000007",
      name: "Soft Drink 1L",
      sku: "GB-BEV-001",
      category_id: "d2000000-0000-4000-8000-000000000003",
      purchase_price: 75,
      selling_price: 95,
      current_stock: 48,
      low_stock_threshold: 24,
      description: "Chilled carbonated soft drink, 1 litre bottle.",
      weekly_units: 52,
    },
    {
      id: "a2000000-0000-4000-8000-000000000008",
      name: "Biscuits Family Pack",
      sku: "GB-SNK-001",
      category_id: "d2000000-0000-4000-8000-000000000004",
      purchase_price: 55,
      selling_price: 75,
      current_stock: 70,
      low_stock_threshold: 20,
      description: "Assorted cream biscuits, family-size pack.",
      weekly_units: 58,
    },
    {
      id: "a2000000-0000-4000-8000-000000000009",
      name: "Fresh Milk 1L",
      sku: "GB-DAI-001",
      category_id: "d2000000-0000-4000-8000-000000000005",
      purchase_price: 82,
      selling_price: 98,
      current_stock: 0,
      low_stock_threshold: 15,
      description: "Pasteurised full-cream milk, 1 litre pack.",
      weekly_units: 62,
    },
    {
      id: "a2000000-0000-4000-8000-000000000010",
      name: "Farm Eggs (12 pcs)",
      sku: "GB-EGG-001",
      category_id: "d2000000-0000-4000-8000-000000000005",
      purchase_price: 125,
      selling_price: 150,
      current_stock: 18,
      low_stock_threshold: 15,
      description: "Farm-fresh brown eggs, dozen pack.",
      weekly_units: 50,
    },
  ],
};

const OPERATIONS_SEEDS: Record<string, MockOperationsSeed> = {
  [NOVA_THREADS_ID]: NOVA_SEED,
  [GREEN_BASKET_ID]: GREEN_BASKET_SEED,
};

export function getOperationsSeed(businessId: string): MockOperationsSeed {
  const seed = OPERATIONS_SEEDS[businessId];
  if (!seed) {
    throw new ApiError({
      code: "NOT_FOUND",
      status: 404,
      message: "The selected business could not be found.",
    });
  }
  return seed;
}

/** Baseline daily revenue implied by the seeded product sales mix. */
export function getDailyRevenueBase(seed: MockOperationsSeed): number {
  const weekly = seed.products.reduce(
    (total, product) => total + product.weekly_units * product.selling_price,
    0,
  );
  return weekly / 7;
}
