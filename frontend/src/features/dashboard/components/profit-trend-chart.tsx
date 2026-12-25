"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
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

interface ProfitTrendChartProps {
  data: PeriodComparisonPoint[];
  currency: string;
}

export function ProfitTrendChart({ data, currency }: ProfitTrendChartProps) {
  const hasData = data.length > 0 && data.some((point) => Number(point.profit) !== 0);

  return (
    <ChartCard
      title="Profit trend"
      description="Net profit per period bucket (revenue minus recorded expenses)."
      className="h-full"
    >
      {!hasData ? (
        <div className="flex h-[260px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          Not enough activity in the selected range to show a profit trend.
        </div>
      ) : (
        <div className="h-[260px] w-full" role="img" aria-label="Net profit trend area chart">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.26} />
                  <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
              <ReferenceLine y={0} stroke="var(--border)" strokeWidth={1} />
              <Tooltip
                cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                content={<ChartTooltip currency={currency} valueType="currency" />}
              />
              <Area
                type="monotone"
                dataKey="profit"
                name="Net profit"
                stroke="var(--chart-2)"
                strokeWidth={2.25}
                fill="url(#profitFill)"
                activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </ChartCard>
  );
}
