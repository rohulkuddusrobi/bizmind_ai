/**
 * Chart colors are CSS custom properties defined in globals.css, so the charts
 * stay consistent with semantic tokens and future theme changes.
 */
export const CHART_COLORS = {
  revenue: "var(--chart-1)",
  profit: "var(--chart-2)",
  expenses: "var(--chart-3)",
  violet: "var(--chart-4)",
  rose: "var(--chart-5)",
  grid: "var(--border)",
  axis: "var(--muted-foreground)",
} as const;

/** Ordered palette for multi-category charts (donut slices, legends). */
export const CATEGORY_SERIES = [
  "var(--chart-1)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-3)",
  "var(--chart-2)",
] as const;

export const INVENTORY_SERIES = {
  in_stock: "var(--chart-2)",
  low_stock: "var(--chart-3)",
  out_of_stock: "var(--chart-5)",
} as const;
