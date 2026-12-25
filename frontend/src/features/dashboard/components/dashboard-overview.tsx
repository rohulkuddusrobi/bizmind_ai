"use client";

import { useEffect, useState } from "react";
import {
  Banknote,
  Boxes,
  Info,
  PiggyBank,
  ReceiptText,
  RefreshCw,
  ShoppingCart,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useBusiness } from "@/features/business/business-provider";
import { getErrorMessage } from "@/lib/api-error";
import { formatRelativeTime } from "@/lib/format";
import { dashboardService } from "@/services";
import type { DashboardOverview as DashboardOverviewData, DashboardQuery } from "@/types";

import { AiInsightsCard } from "./ai-insights-card";
import { CategorySalesChart } from "./category-sales-chart";
import { DateRangeFilter } from "./date-range-filter";
import { InventoryStatusChart } from "./inventory-status-chart";
import { KpiCard } from "./kpi-card";
import { LowStockAlerts } from "./low-stock-alerts";
import { OverviewSkeleton } from "./overview-skeleton";
import { ProfitTrendChart } from "./profit-trend-chart";
import { RecentTransactions } from "./recent-transactions";
import { RevenueExpensesChart } from "./revenue-expenses-chart";
import { SalesTrendChart } from "./sales-trend-chart";
import { TopProductsList } from "./top-products-list";

const DEFAULT_QUERY: DashboardQuery = { preset: "7d" };

interface OverviewState {
  key: string;
  status: "ready" | "error";
  data?: DashboardOverviewData;
  error?: string;
}

export function DashboardOverview() {
  const { activeBusinessId, activeBusiness, user } = useBusiness();
  const [query, setQuery] = useState<DashboardQuery>(DEFAULT_QUERY);
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<OverviewState | null>(null);

  const requestKey = `${activeBusinessId ?? "none"}|${query.preset}|${query.from ?? ""}|${query.to ?? ""}|${reloadToken}`;

  useEffect(() => {
    if (!activeBusinessId) return;
    let cancelled = false;
    const key = `${activeBusinessId}|${query.preset}|${query.from ?? ""}|${query.to ?? ""}|${reloadToken}`;

    dashboardService.getOverview(activeBusinessId, query).then(
      (data) => {
        if (!cancelled) setState({ key, status: "ready", data });
      },
      (error: unknown) => {
        if (!cancelled) {
          setState({
            key,
            status: "error",
            error: getErrorMessage(error, "We could not load the overview for this period."),
          });
        }
      },
    );

    return () => {
      cancelled = true;
    };
  }, [activeBusinessId, query, reloadToken]);

  const current = state && state.key === requestKey ? state : null;
  const data = current?.status === "ready" ? current.data : undefined;
  const loading = !current;
  const firstName = user?.full_name.split(" ")[0];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Workspace · Overview
          </p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[1.75rem]">
            {firstName ? `Welcome back, ${firstName}` : "Business overview"}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            {activeBusiness ? (
              <>
                Here is how <span className="font-medium text-foreground">{activeBusiness.name}</span>{" "}
                is performing. Figures are sample data until your backend is connected.
              </>
            ) : (
              "Loading your business overview."
            )}
          </p>
        </div>

        <DateRangeFilter
          value={query}
          onChange={setQuery}
          rangeLabel={data?.range.label}
        />
      </div>

      <div className="mt-6">
        {loading && <OverviewSkeleton />}

        {current?.status === "error" && (
          <div
            role="alert"
            className="flex flex-col items-center rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-12 text-center"
          >
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-rose-600 shadow-card">
              <TriangleAlert className="size-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-heading text-lg font-bold tracking-[-0.02em] text-slate-900">
              We could not load this overview
            </h2>
            <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-600">
              {current.error ?? "Something went wrong while loading the dashboard data."}
            </p>
            <Button
              type="button"
              size="lg"
              className="mt-5 h-11"
              onClick={() => setReloadToken((token) => token + 1)}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {data && (
          <div className="space-y-4">
            {Number(data.kpis.total_orders.value) === 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-[0.8125rem] leading-relaxed text-blue-950">
                <Info className="mt-0.5 size-4 shrink-0 text-blue-600" aria-hidden="true" />
                <p>
                  No sales were recorded in this period yet. Sales and expense charts will fill in
                  as transactions are added. Try a wider date range to see more activity.
                </p>
              </div>
            )}

            {/* KPI cards */}
            <section aria-label="Key performance indicators">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                <KpiCard
                  label="Total revenue"
                  metric={data.kpis.total_revenue}
                  icon={Banknote}
                  format="currency"
                  currency={data.currency}
                  tone="revenue"
                />
                <KpiCard
                  label="Net profit"
                  metric={data.kpis.net_profit}
                  icon={PiggyBank}
                  format="currency"
                  currency={data.currency}
                  tone="profit"
                />
                <KpiCard
                  label="Total expenses"
                  metric={data.kpis.total_expenses}
                  icon={ReceiptText}
                  format="currency"
                  currency={data.currency}
                  tone="expenses"
                  upIsGood={false}
                />
                <KpiCard
                  label="Total orders"
                  metric={data.kpis.total_orders}
                  icon={ShoppingCart}
                  format="number"
                  tone="orders"
                />
                <KpiCard
                  label="Products in stock"
                  metric={data.kpis.products_in_stock}
                  icon={Boxes}
                  format="number"
                  tone="stock"
                  showTrend={false}
                />
              </div>
            </section>

            {/* Sales trend + category mix */}
            <div className="grid gap-4 xl:grid-cols-3">
              <div className="min-w-0 xl:col-span-2">
                <SalesTrendChart trends={data.sales_trends} currency={data.currency} />
              </div>
              <div className="min-w-0">
                <CategorySalesChart data={data.category_sales} currency={data.currency} />
              </div>
            </div>

            {/* Revenue vs expenses + profit trend */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0">
                <RevenueExpensesChart data={data.period_comparison} currency={data.currency} />
              </div>
              <div className="min-w-0">
                <ProfitTrendChart data={data.period_comparison} currency={data.currency} />
              </div>
            </div>

            {/* Top products + insights */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0">
                <TopProductsList products={data.top_products} currency={data.currency} />
              </div>
              <div className="min-w-0">
                <AiInsightsCard insights={data.insights} source={data.insights_source} />
              </div>
            </div>

            {/* Inventory health */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0">
                <InventoryStatusChart data={data.inventory_status} />
              </div>
              <div className="min-w-0">
                <LowStockAlerts alerts={data.low_stock_alerts} />
              </div>
            </div>

            {/* Recent transactions */}
            <RecentTransactions transactions={data.recent_transactions} currency={data.currency} />

            <p className="flex flex-wrap items-center justify-end gap-x-1.5 text-xs text-muted-foreground">
              Preview data · Last updated {formatRelativeTime(data.generated_at)}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
