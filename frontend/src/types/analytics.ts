import type { ISODate, ISODateTime, DecimalString, CurrencyCode, UUID } from "./common";
import type { LowStockAlert } from "./inventory";
import type { SaleSummary } from "./sales";

/* ----------------------------- Dashboard -------------------------------- */

export type DashboardPreset = "today" | "7d" | "month" | "custom";

export interface DashboardQuery {
  preset: DashboardPreset;
  /** Required when preset is "custom" (inclusive). */
  from?: ISODate;
  /** Required when preset is "custom" (inclusive). */
  to?: ISODate;
}

export interface KpiMetric {
  value: DecimalString;
  change_percent: number;
  trend: "up" | "down" | "flat";
  /** e.g. "vs previous 7 days" or "of 10 SKUs in stock". */
  comparison_label: string;
  hint?: string;
}

export interface SalesTrendPoint {
  label: string;
  period_start?: ISODate;
  revenue: DecimalString;
  orders: number;
}

export type SalesTrendGranularity = "daily" | "weekly" | "monthly";

export interface SalesTrends {
  daily: SalesTrendPoint[];
  weekly: SalesTrendPoint[];
  monthly: SalesTrendPoint[];
}

/** One bucket of the selected range, shared by Revenue vs Expenses and Profit Trend. */
export interface PeriodComparisonPoint {
  label: string;
  revenue: DecimalString;
  expenses: DecimalString;
  profit: DecimalString;
}

export interface TopProduct {
  product_id: UUID;
  name: string;
  sku: string;
  units_sold: number;
  revenue: DecimalString;
  share_percent: number;
}

export interface CategorySales {
  category_id: UUID | null;
  name: string;
  revenue: DecimalString;
  share_percent: number;
}

export interface InventoryStatusSummary {
  in_stock: number;
  low_stock: number;
  out_of_stock: number;
  total_products: number;
}

export type InsightCategory = "inventory" | "sales" | "profit" | "expense" | "general";

export interface BusinessInsight {
  id: string;
  category: InsightCategory;
  title: string;
  description: string;
  metric_label?: string;
  metric_value?: string;
}

export interface DashboardOverview {
  business_id: UUID;
  range: { preset: DashboardPreset; from: ISODate; to: ISODate; label: string };
  currency: CurrencyCode;
  generated_at: ISODateTime;
  kpis: {
    total_revenue: KpiMetric;
    net_profit: KpiMetric;
    total_expenses: KpiMetric;
    total_orders: KpiMetric;
    products_in_stock: KpiMetric;
  };
  /** Rolling daily (14d), weekly (8w) and monthly (6m) series for the chart toggle. */
  sales_trends: SalesTrends;
  period_comparison: PeriodComparisonPoint[];
  top_products: TopProduct[];
  category_sales: CategorySales[];
  inventory_status: InventoryStatusSummary;
  low_stock_alerts: LowStockAlert[];
  recent_transactions: SaleSummary[];
  insights: BusinessInsight[];
  /**
   * "demo" means sample content authored for the frontend preview.
   * "ai" is reserved for responses produced by the backend LLM pipeline.
   */
  insights_source: "demo" | "ai";
}

export interface DashboardService {
  getOverview(businessId: UUID, query: DashboardQuery): Promise<DashboardOverview>;
}

/* ------------------------------ Reports --------------------------------- */

export type ReportType =
  | "sales"
  | "profit_loss"
  | "expenses"
  | "product_performance"
  | "inventory"
  | "monthly_comparison";

export type ReportFormat = "pdf" | "xlsx";

export type ReportColumnType = "string" | "number" | "currency" | "date" | "percent";

export interface ReportColumn {
  key: string;
  label: string;
  data_type: ReportColumnType;
  align?: "left" | "right" | "center";
}

export interface ReportTable {
  columns: ReportColumn[];
  rows: Record<string, string | number | null>[];
  totals?: Record<string, string | number | null>;
}

export interface ReportSummaryItem {
  key: string;
  label: string;
  value: string;
  format: "currency" | "number" | "percent" | "text";
  change_percent?: number;
}

export interface ReportChartSeries {
  name: string;
  data: number[];
}

/**
 * Uniform envelope returned by every report endpoint. The report's `table.columns`,
 * `summary[].key` and `chart.series[].name` values per report are listed in
 * API_CONTRACT.md §10.
 */
export interface ReportDocument {
  report_type: ReportType;
  title: string;
  generated_at: ISODateTime;
  currency: CurrencyCode;
  range: { from: ISODate; to: ISODate; group_by: "day" | "week" | "month" };
  summary: ReportSummaryItem[];
  table: ReportTable;
  chart: { labels: string[]; series: ReportChartSeries[] } | null;
  notes: string[];
}

export interface ReportParams {
  date_from?: ISODate;
  date_to?: ISODate;
  group_by?: "day" | "week" | "month";
  preset?: "today" | "7d" | "30d" | "month" | "custom";
}

export interface ExportRequestParams extends ReportParams {
  format: ReportFormat;
}

export interface ExportResult {
  report_type: ReportType;
  format: ReportFormat;
  file_name: string;
  download_url: string;
  expires_at: ISODateTime;
}

export interface AnalyticsService {
  getSalesReport(businessId: UUID, params?: ReportParams): Promise<ReportDocument>;
  getProfitLossReport(businessId: UUID, params?: ReportParams): Promise<ReportDocument>;
  getExpenseReport(businessId: UUID, params?: ReportParams): Promise<ReportDocument>;
  getProductPerformance(businessId: UUID, params?: ReportParams): Promise<ReportDocument>;
  getInventoryReport(businessId: UUID): Promise<ReportDocument>;
  getMonthlyComparison(businessId: UUID, params?: { months?: number }): Promise<ReportDocument>;
  exportReport(
    businessId: UUID,
    reportType: ReportType,
    params: ExportRequestParams,
  ): Promise<ExportResult>;
}
