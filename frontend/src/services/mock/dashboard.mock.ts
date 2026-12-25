import { ApiError } from "@/lib/api-error";
import { addDays, daysBetweenInclusive, fromISODate, isValidISODate, startOfDay, toISODate } from "@/lib/date";
import { formatDate } from "@/lib/format";
import type {
  BusinessInsight,
  CategorySales,
  DashboardOverview,
  DashboardPreset,
  DashboardService,
  KpiMetric,
  LowStockAlert,
  PeriodComparisonPoint,
  SaleSummary,
  SalesTrendPoint,
  SalesTrends,
  TopProduct,
  TrendDirection,
} from "@/types";
import type { PaymentMethod, SaleStatus } from "@/types";

import { getBusinessRecord } from "./data/businesses";
import {
  getDailyRevenueBase,
  getOperationsSeed,
  type MockOperationsSeed,
} from "./data/operations";
import { mockDelay, roundMoney, roundTo } from "./mock-utils";

/* ----------------------------- Deterministic series --------------------- */

const WEEKDAY_FACTORS = [0.92, 0.9, 0.95, 0.98, 1.04, 1.16, 1.1] as const;

function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
}

interface Totals {
  revenue: number;
  expenses: number;
  orders: number;
}

function totalsForDay(seed: MockOperationsSeed, date: Date): Totals {
  const base = getDailyRevenueBase(seed);
  const n = dayNumber(date) + seed.trend_offset;
  const factor =
    WEEKDAY_FACTORS[date.getDay()] * (0.92 + 0.1 * Math.sin(n / 3.7) + 0.04 * Math.sin(n / 1.3 + 1.7));
  const revenue = base * factor;
  const expenseRatio = Math.max(0.2, seed.expense_ratio + 0.03 * Math.sin(n / 4.1 + 0.5));
  const expenses = revenue * expenseRatio;
  const orders = Math.max(1, Math.round(revenue / seed.avg_order_value));
  return { revenue, expenses, orders };
}

function totalsForRange(seed: MockOperationsSeed, from: Date, to: Date): Totals {
  const totals: Totals = { revenue: 0, expenses: 0, orders: 0 };
  let cursor = from;
  let guard = 0;
  while (cursor.getTime() <= to.getTime() && guard < 800) {
    const day = totalsForDay(seed, cursor);
    totals.revenue += day.revenue;
    totals.expenses += day.expenses;
    totals.orders += day.orders;
    cursor = addDays(cursor, 1);
    guard += 1;
  }
  return totals;
}

/* ----------------------------- Range resolution ------------------------- */

interface ResolvedRange {
  from: Date;
  to: Date;
  fromISO: string;
  toISO: string;
  label: string;
  preset: DashboardPreset;
}

function resolveRange(query: { preset: DashboardPreset; from?: string; to?: string }, today: Date): ResolvedRange {
  switch (query.preset) {
    case "today":
      return {
        from: today,
        to: today,
        fromISO: toISODate(today),
        toISO: toISODate(today),
        label: `Today · ${formatDate(today, "short")}`,
        preset: "today",
      };
    case "7d": {
      const from = addDays(today, -6);
      return {
        from,
        to: today,
        fromISO: toISODate(from),
        toISO: toISODate(today),
        label: `Last 7 days · ${formatDate(from, "short")} – ${formatDate(today, "short")}`,
        preset: "7d",
      };
    }
    case "month": {
      const from = new Date(today.getFullYear(), today.getMonth(), 1);
      return {
        from,
        to: today,
        fromISO: toISODate(from),
        toISO: toISODate(today),
        label: `This month · ${formatDate(from, "short")} – ${formatDate(today, "short")}`,
        preset: "month",
      };
    }
    case "custom":
    default: {
      if (!isValidISODate(query.from) || !isValidISODate(query.to)) {
        throw new ApiError({
          code: "VALIDATION_ERROR",
          status: 422,
          message: "Choose both a start and an end date for the custom range.",
          details: [{ field: "from", message: "A valid start and end date are required." }],
        });
      }
      let from = startOfDay(fromISODate(query.from));
      let to = startOfDay(fromISODate(query.to));
      if (from.getTime() > to.getTime()) {
        const swap = from;
        from = to;
        to = swap;
      }
      const days = daysBetweenInclusive(toISODate(from), toISODate(to));
      if (to.getTime() > today.getTime() || days > 366) {
        throw new ApiError({
          code: "VALIDATION_ERROR",
          status: 422,
          message: "Custom ranges can cover up to 366 days and cannot end in the future.",
          details: [{ field: "to", message: "Range must end on or before today and span at most 366 days." }],
        });
      }
      return {
        from,
        to,
        fromISO: toISODate(from),
        toISO: toISODate(to),
        label: `${formatDate(from, "medium")} – ${formatDate(to, "medium")}`,
        preset: "custom",
      };
    }
  }
}

/* ----------------------------- KPI helpers ------------------------------ */

function changePercent(current: number, previous: number): number {
  if (previous <= 0) return current > 0 ? 100 : 0;
  return roundTo(((current - previous) / previous) * 100, 1);
}

function trendOf(change: number): TrendDirection {
  if (change > 0.05) return "up";
  if (change < -0.05) return "down";
  return "flat";
}

function moneyKpi(value: number, change: number, comparisonLabel: string): KpiMetric {
  return {
    value: roundMoney(value),
    change_percent: change,
    trend: trendOf(change),
    comparison_label: comparisonLabel,
  };
}

function countKpi(value: number, change: number, comparisonLabel: string, hint?: string): KpiMetric {
  return {
    value: String(Math.max(0, Math.round(value))),
    change_percent: change,
    trend: trendOf(change),
    comparison_label: comparisonLabel,
    ...(hint ? { hint } : {}),
  };
}

/* ----------------------------- Period comparison ------------------------ */

const DAY_PARTS = [
  { label: "9am–12pm", weight: 0.135 },
  { label: "12–3pm", weight: 0.235 },
  { label: "3–6pm", weight: 0.24 },
  { label: "6–9pm", weight: 0.39 },
] as const;

function buildPeriodComparison(
  seed: MockOperationsSeed,
  range: ResolvedRange,
  todayTotals: Totals,
): PeriodComparisonPoint[] {
  if (range.preset === "today") {
    return DAY_PARTS.map((part) => {
      const revenue = todayTotals.revenue * part.weight;
      const expenses = todayTotals.expenses * part.weight;
      return {
        label: part.label,
        revenue: roundMoney(revenue),
        expenses: roundMoney(expenses),
        profit: roundMoney(revenue - expenses),
      };
    });
  }

  const days = daysBetweenInclusive(range.fromISO, range.toISO);
  const bucketCount = days <= 7 ? days : Math.min(6, days);
  const baseSize = Math.floor(days / bucketCount);
  const remainder = days % bucketCount;

  const points: PeriodComparisonPoint[] = [];
  let cursor = range.from;
  for (let index = 0; index < bucketCount; index += 1) {
    const size = baseSize + (index < remainder ? 1 : 0);
    const end = addDays(cursor, size - 1);
    const totals = totalsForRange(seed, cursor, end);
    points.push({
      label: formatDate(cursor, "short"),
      revenue: roundMoney(totals.revenue),
      expenses: roundMoney(totals.expenses),
      profit: roundMoney(totals.revenue - totals.expenses),
    });
    cursor = addDays(end, 1);
  }
  return points;
}

/* ----------------------------- Sales trends ----------------------------- */

function trendPoint(seed: MockOperationsSeed, from: Date, to: Date, label: string): SalesTrendPoint {
  const totals = totalsForRange(seed, from, to);
  return {
    label,
    period_start: toISODate(from),
    revenue: roundMoney(totals.revenue),
    orders: totals.orders,
  };
}

function buildSalesTrends(seed: MockOperationsSeed, today: Date): SalesTrends {
  const daily: SalesTrendPoint[] = [];
  for (let offset = 13; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    daily.push(trendPoint(seed, date, date, formatDate(date, "short")));
  }

  const weekly: SalesTrendPoint[] = [];
  for (let week = 7; week >= 0; week -= 1) {
    const start = addDays(today, -7 * week - 6);
    const end = addDays(start, 6);
    weekly.push(trendPoint(seed, start, end, formatDate(start, "short")));
  }

  const monthly: SalesTrendPoint[] = [];
  for (let monthsAgo = 5; monthsAgo >= 0; monthsAgo -= 1) {
    const start = new Date(today.getFullYear(), today.getMonth() - monthsAgo, 1);
    const end =
      monthsAgo === 0
        ? today
        : new Date(today.getFullYear(), today.getMonth() - monthsAgo + 1, 0);
    monthly.push(trendPoint(seed, start, end, formatDate(start, "monthShort")));
  }

  return { daily, weekly, monthly };
}

/* ----------------------------- Product analytics ------------------------ */

function buildProductAnalytics(seed: MockOperationsSeed, rangeDays: number) {
  const scale = rangeDays / 7;
  const rows = seed.products.map((product) => {
    const units = Math.max(1, Math.round(product.weekly_units * scale));
    return {
      ...product,
      units,
      revenue: units * product.selling_price,
    };
  });

  const totalRevenue = rows.reduce((sum, row) => sum + row.revenue, 0) || 1;

  const topProducts: TopProduct[] = [...rows]
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)
    .map((row) => ({
      product_id: row.id,
      name: row.name,
      sku: row.sku,
      units_sold: row.units,
      revenue: roundMoney(row.revenue),
      share_percent: roundTo((row.revenue / totalRevenue) * 100, 1),
    }));

  const categoryMap = new Map<string, { name: string; revenue: number }>();
  for (const category of seed.categories) {
    categoryMap.set(category.id, { name: category.name, revenue: 0 });
  }
  for (const row of rows) {
    const entry = categoryMap.get(row.category_id);
    if (entry) entry.revenue += row.revenue;
  }

  const categorySales: CategorySales[] = [...categoryMap.entries()]
    .map(([categoryId, entry]) => ({
      category_id: categoryId,
      name: entry.name,
      revenue: roundMoney(entry.revenue),
      share_percent: roundTo((entry.revenue / totalRevenue) * 100, 1),
    }))
    .sort((a, b) => Number(b.revenue) - Number(a.revenue));

  return { topProducts, categorySales };
}

/* ----------------------------- Inventory -------------------------------- */

function buildInventory(seed: MockOperationsSeed) {
  const alerts: LowStockAlert[] = [];
  let inStock = 0;
  let lowStock = 0;
  let outOfStock = 0;

  for (const product of seed.products) {
    if (product.current_stock <= 0) {
      outOfStock += 1;
      alerts.push({
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        current_stock: 0,
        low_stock_threshold: product.low_stock_threshold,
        status: "out_of_stock",
      });
    } else if (product.current_stock <= product.low_stock_threshold) {
      lowStock += 1;
      alerts.push({
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        current_stock: product.current_stock,
        low_stock_threshold: product.low_stock_threshold,
        status: "low_stock",
      });
    } else {
      inStock += 1;
    }
  }

  alerts.sort((a, b) => a.current_stock - b.current_stock || a.name.localeCompare(b.name));

  return {
    summary: {
      in_stock: inStock,
      low_stock: lowStock,
      out_of_stock: outOfStock,
      total_products: seed.products.length,
    },
    alerts,
  };
}

/* ----------------------------- Recent transactions ---------------------- */

const PAYMENT_ROTATION: PaymentMethod[] = [
  "cash",
  "mobile_banking",
  "card",
  "cash",
  "bank_transfer",
  "mobile_banking",
];

const STATUS_ROTATION: SaleStatus[] = [
  "completed",
  "completed",
  "completed",
  "completed",
  "pending",
  "completed",
];

function compactDate(date: Date): string {
  return `${date.getFullYear()}${`${date.getMonth() + 1}`.padStart(2, "0")}${`${date.getDate()}`.padStart(2, "0")}`;
}

function buildRecentTransactions(seed: MockOperationsSeed, today: Date): SaleSummary[] {
  const baseSequence = 1280 + (dayNumber(today) % 60);
  const transactions: SaleSummary[] = [];

  for (let index = 0; index < 6; index += 1) {
    const date = addDays(today, -index);
    const variance = 0.86 + 0.06 * ((index * 3) % 5);
    const net = roundTo(seed.avg_order_value * variance, 2);
    const discount = index === 2 ? roundTo(net * 0.05, 2) : index === 4 ? roundTo(net * 0.03, 2) : 0;
    const total = roundTo(net + discount, 2);
    const created = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 19 - index, 12 + index * 3);

    transactions.push({
      id: `f1000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
      invoice_number: `${seed.invoice_prefix}-${compactDate(date)}-${baseSequence - index * 3}`,
      sale_date: toISODate(date),
      customer_name: seed.customers[index % seed.customers.length],
      total_amount: roundMoney(total),
      discount: roundMoney(discount),
      net_amount: roundMoney(net),
      payment_method: PAYMENT_ROTATION[index],
      status: STATUS_ROTATION[index],
      items_count: 1 + (index % 4),
      created_at: created.toISOString(),
    });
  }

  return transactions;
}

/* ----------------------------- Sample insights -------------------------- */

function buildInsights(
  seed: MockOperationsSeed,
  alerts: LowStockAlert[],
  topProducts: TopProduct[],
  totals: Totals,
): BusinessInsight[] {
  const critical = alerts[0];
  const leader = topProducts[0];
  const expenseShare = totals.revenue > 0 ? roundTo((totals.expenses / totals.revenue) * 100, 1) : 0;

  const insights: BusinessInsight[] = [];

  if (critical) {
    insights.push({
      id: "sample-inventory",
      category: "inventory",
      title: critical.current_stock === 0 ? `Restock ${critical.name} today` : `Restock ${critical.name} soon`,
      description:
        critical.current_stock === 0
          ? `${critical.name} (${critical.sku}) has no units left. Reorder before the next selling day to avoid missed sales.`
          : `${critical.name} (${critical.sku}) has ${critical.current_stock} units left, below its reorder level of ${critical.low_stock_threshold}.`,
      metric_label: "Units on hand",
      metric_value: String(critical.current_stock),
    });
  }

  if (leader) {
    insights.push({
      id: "sample-sales",
      category: "sales",
      title: `${leader.name} is leading product sales`,
      description: `${leader.name} contributed ${leader.share_percent}% of seeded product revenue in the selected period. Keep it well stocked and visible in your shop.`,
      metric_label: "Share of revenue",
      metric_value: `${leader.share_percent}%`,
    });
  }

  insights.push({
    id: "sample-expenses",
    category: "profit",
    title: "Keep an eye on your expense ratio",
    description: `Operating expenses used about ${expenseShare}% of seeded revenue in this period. Review your largest cost lines before committing to the next reorder.`,
    metric_label: "Expense ratio",
    metric_value: `${expenseShare}%`,
  });

  return insights;
}

/* ----------------------------- Service ---------------------------------- */

export const dashboardMockService: DashboardService = {
  async getOverview(businessId, query): Promise<DashboardOverview> {
    await mockDelay();

    const business = getBusinessRecord(businessId);
    if (!business) {
      throw new ApiError({
        code: "NOT_FOUND",
        status: 404,
        message: "The selected business could not be found.",
      });
    }

    const seed = getOperationsSeed(businessId);
    const today = startOfDay(new Date());
    const range = resolveRange(query, today);
    const rangeDays = daysBetweenInclusive(range.fromISO, range.toISO);

    const current = totalsForRange(seed, range.from, range.to);
    const previousTo = addDays(range.from, -1);
    const previousFrom = addDays(previousTo, -(rangeDays - 1));
    const previous = totalsForRange(seed, previousFrom, previousTo);

    const comparisonLabel =
      range.preset === "today"
        ? "vs yesterday"
        : range.preset === "7d"
          ? "vs previous 7 days"
          : "vs previous period";

    const inventory = buildInventory(seed);
    const { topProducts, categorySales } = buildProductAnalytics(seed, rangeDays);
    const inStockCount = inventory.summary.in_stock + inventory.summary.low_stock;
    const attentionCount = inventory.summary.low_stock + inventory.summary.out_of_stock;

    const kpis: DashboardOverview["kpis"] = {
      total_revenue: moneyKpi(
        current.revenue,
        changePercent(current.revenue, previous.revenue),
        comparisonLabel,
      ),
      net_profit: moneyKpi(
        current.revenue - current.expenses,
        changePercent(current.revenue - current.expenses, previous.revenue - previous.expenses),
        comparisonLabel,
      ),
      total_expenses: moneyKpi(
        current.expenses,
        changePercent(current.expenses, previous.expenses),
        comparisonLabel,
      ),
      total_orders: countKpi(
        current.orders,
        changePercent(current.orders, previous.orders),
        comparisonLabel,
      ),
      products_in_stock: countKpi(
        inStockCount,
        0,
        `of ${inventory.summary.total_products} SKUs in catalogue`,
        attentionCount > 0
          ? `${attentionCount} product${attentionCount === 1 ? "" : "s"} need${attentionCount === 1 ? "s" : ""} restocking`
          : "All products are above their reorder level",
      ),
    };

    const salesTrends = buildSalesTrends(seed, today);
    const periodComparison = buildPeriodComparison(seed, range, current);
    const recentTransactions = buildRecentTransactions(seed, today);
    const insights = buildInsights(seed, inventory.alerts, topProducts, current);

    return {
      business_id: businessId,
      range: {
        preset: range.preset,
        from: range.fromISO,
        to: range.toISO,
        label: range.label,
      },
      currency: business.currency,
      generated_at: new Date().toISOString(),
      kpis,
      sales_trends: salesTrends,
      period_comparison: periodComparison,
      top_products: topProducts,
      category_sales: categorySales,
      inventory_status: inventory.summary,
      low_stock_alerts: inventory.alerts,
      recent_transactions: recentTransactions,
      insights,
      insights_source: "demo",
    };
  },
};
