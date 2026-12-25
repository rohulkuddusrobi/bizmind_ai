"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART_COLORS } from "@/config/charts";
import { formatCurrency } from "@/lib/format";
import type { PeriodComparisonPoint } from "@/types";

import { ChartCard } from "./chart-card";
import { ChartTooltip } from "./chart-tooltip";

interface RevenueExpensesChartProps {
  data: PeriodComparisonPoint[];
  currency: string;
}

export function RevenueExpensesChart({ data, currency }: RevenueExpensesChartProps) {
  const hasData = data.length > 0 && data.some((point) => Number(point.revenue) > 0 || Number(point.expenses) > 0);

  return (
    <ChartCard
      title="Revenue vs expenses"
      description="Compare money coming in with operating costs for each period bucket."
      className="h-full"
      action={
        <ul className="flex items-center gap-3 text-xs text-muted-foreground" aria-label="Chart legend">
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--chart-1)]" aria-hidden="true" />
            Revenue
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[var(--chart-3)]" aria-hidden="true" />
            Expenses
          </li>
        </ul>
      }
    >
      {!hasData ? (
        <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          No revenue or expenses in the selected range.
        </div>
      ) : (
        <div className="h-[260px] w-full" role="img" aria-label="Revenue versus expenses bar chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
              <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                minTickGap={12}
                tickMargin={10}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              />
              <YAxis
                width={58}
                tickLine={false}
                axisLine={false}
                tickMargin={6}
                tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                tickFormatter={(value: number) => formatCurrency(value, { currency, compact: true })}
              />
              <Tooltip
                cursor={{ fill: "var(--muted)", opacity: 0.55 }}
                content={<ChartTooltip currency={currency} valueType="currency" />}
              />
              <Bar
                dataKey="revenue"
                name="Revenue"
                fill="var(--chart-1)"
                radius={[6, 6, 0, 0]}
                maxBarSize={26}
              />
              <Bar
                dataKey="expenses"
                name="Expenses"
                fill="var(--chart-3)"
                radius={[6, 6, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
