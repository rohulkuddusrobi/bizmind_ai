"use client";

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { INVENTORY_SERIES } from "@/config/charts";
import { formatNumber } from "@/lib/format";
import type { InventoryStatusSummary } from "@/types";

import { ChartCard } from "./chart-card";
import { ChartTooltip } from "./chart-tooltip";

interface InventoryStatusChartProps {
  data: InventoryStatusSummary;
}

export function InventoryStatusChart({ data }: InventoryStatusChartProps) {
  const rows = [
    {
      key: "in_stock" as const,
      label: "In stock",
      value: data.in_stock,
      color: INVENTORY_SERIES.in_stock,
    },
    {
      key: "low_stock" as const,
      label: "Low stock",
      value: data.low_stock,
      color: INVENTORY_SERIES.low_stock,
    },
    {
      key: "out_of_stock" as const,
      label: "Out of stock",
      value: data.out_of_stock,
      color: INVENTORY_SERIES.out_of_stock,
    },
  ];
  const chartData = rows.filter((row) => row.value > 0);
  const total = data.total_products;

  return (
    <ChartCard
      title="Inventory status"
      description="How your catalogue's stock levels break down right now."
      className="h-full"
    >
      {total === 0 ? (
        <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground">
          Add products to start tracking stock levels.
        </div>
      ) : (
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative h-[176px] w-[176px] shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="66%"
                  outerRadius="94%"
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {chartData.map((row) => (
                    <Cell key={row.key} fill={row.color} />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip valueType="number" />} />
              </PieChart>
            </ResponsiveContainer>
            <div
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
              aria-hidden="true"
            >
              <span className="font-heading text-2xl leading-none font-bold tracking-[-0.03em] text-foreground tabular-nums">
                {formatNumber(total)}
              </span>
              <span className="mt-1 text-[0.6875rem] font-medium text-muted-foreground">
                product{total === 1 ? "" : "s"}
              </span>
            </div>
          </div>

          <ul className="w-full min-w-0 flex-1 space-y-3" aria-label="Inventory status breakdown">
            {rows.map((row) => (
              <li key={row.key} className="flex items-center gap-2.5 text-sm">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: row.color }}
                  aria-hidden="true"
                />
                <span className="flex-1 text-slate-700">{row.label}</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatNumber(row.value)}
                </span>
                <span className="w-11 text-right text-xs text-muted-foreground tabular-nums">
                  {total > 0 ? `${Math.round((row.value / total) * 100)}%` : "0%"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </ChartCard>
  );
}
