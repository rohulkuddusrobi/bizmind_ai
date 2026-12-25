"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CHART_COLORS } from "@/config/charts";
import { formatCurrency, formatNumber } from "@/lib/format";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SalesTrendGranularity, SalesTrends } from "@/types";

import { ChartCard } from "./chart-card";
import { ChartTooltip } from "./chart-tooltip";

interface SalesTrendChartProps {
  trends: SalesTrends;
  currency: string;
}

const GRANULARITIES: {
  value: SalesTrendGranularity;
  label: string;
  caption: string;
}[] = [
  { value: "daily", label: "Daily", caption: "Rolling 14 days" },
  { value: "weekly", label: "Weekly", caption: "Rolling 8 weeks" },
  { value: "monthly", label: "Monthly", caption: "Rolling 6 months" },
];

function formatAxisValue(value: number, currency: string) {
  return formatCurrency(value, { currency, compact: true });
}

export function SalesTrendChart({ trends, currency }: SalesTrendChartProps) {
  return (
    <Tabs defaultValue="daily" className="min-w-0 gap-0">
      <ChartCard
        title="Sales trend"
        description="Revenue over time. Switch between daily, weekly and monthly views."
        className="h-full"
        action={
          <TabsList aria-label="Sales trend granularity" className="h-9">
            {GRANULARITIES.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="px-3 text-xs">
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        }
      >
        {GRANULARITIES.map((item) => {
          const series = trends[item.value];
          const total = series.reduce((sum, point) => sum + Number(point.revenue), 0);
          const orders = series.reduce((sum, point) => sum + point.orders, 0);

          return (
            <TabsContent key={item.value} value={item.value} className="mt-0 outline-none">
              <div className="mb-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <p className="text-xs text-muted-foreground">{item.caption}</p>
                <p className="text-xs text-muted-foreground">
                  Total{" "}
                  <span className="font-semibold text-foreground">
                    {formatCurrency(total, { currency, compact: true })}
                  </span>{" "}
                  · {formatNumber(orders)} orders
                </p>
              </div>

              {series.length === 0 ? (
                <div className="flex h-[280px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
                  No sales recorded in this window yet.
                </div>
              ) : (
                <div className="h-[280px] w-full" role="img" aria-label={`${item.label} sales trend chart`}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="salesRevenueFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.24} />
                          <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        minTickGap={22}
                        tickMargin={10}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                      />
                      <YAxis
                        width={58}
                        tickLine={false}
                        axisLine={false}
                        tickMargin={6}
                        tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                        tickFormatter={(value: number) => formatAxisValue(value, currency)}
                      />
                      <Tooltip
                        cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
                        content={<ChartTooltip currency={currency} valueType="currency" />}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="var(--chart-1)"
                        strokeWidth={2.25}
                        fill="url(#salesRevenueFill)"
                        activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)" }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </TabsContent>
          );
        })}
      </ChartCard>
    </Tabs>
  );
}
