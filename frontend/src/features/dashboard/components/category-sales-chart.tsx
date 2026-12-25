"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { CATEGORY_SERIES } from "@/config/charts";
import { formatCurrency } from "@/lib/format";
import type { CategorySales } from "@/types";

import { ChartCard } from "./chart-card";
import { ChartTooltip } from "./chart-tooltip";

interface CategorySalesChartProps {
  data: CategorySales[];
  currency: string;
}

export function CategorySalesChart({ data, currency }: CategorySalesChartProps) {
  const total = data.reduce((sum, item) => sum + Number(item.revenue), 0);
  const chartData = data.map((item) => ({
    name: item.name,
    value: Number(item.revenue),
    revenue: item.revenue,
    share: item.share_percent,
  }));

  return (
    <ChartCard
      title="Sales by category"
      description="Share of revenue across product categories in the selected range."
      className="h-full"
    >
      {chartData.length === 0 || total <= 0 ? (
        <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-center text-sm text-muted-foreground">
          No category sales in this range yet.
        </div>
      ) : (
        <div>
          <div className="relative mx-auto h-[188px] w-full max-w-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="64%"
                  outerRadius="92%"
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {chartData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={CATEGORY_SERIES[index % CATEGORY_SERIES.length]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip currency={currency} valueType="currency" />} />
              </PieChart>
            </ResponsiveContainer>
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              aria-hidden="true"
            >
              <span className="text-[0.6875rem] font-medium text-muted-foreground">Total</span>
              <span className="font-heading text-lg font-bold tracking-[-0.02em] text-foreground tabular-nums">
                {formatCurrency(total, { currency, compact: true })}
              </span>
            </div>
          </div>

          <ul className="mt-4 space-y-2.5" aria-label="Category sales breakdown">
            {data.map((item, index) => (
              <li key={item.category_id ?? item.name} className="flex items-start gap-2.5 text-sm">
                <span
                  className="mt-1.5 size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: CATEGORY_SERIES[index % CATEGORY_SERIES.length] }}
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1 truncate text-slate-700">{item.name}</span>
                <span className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">
                  {item.share_percent.toFixed(1)}%
                </span>
                <span className="w-20 shrink-0 text-right text-xs font-semibold leading-5 text-slate-900 tabular-nums">
                  {formatCurrency(item.revenue, { currency, compact: true })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
