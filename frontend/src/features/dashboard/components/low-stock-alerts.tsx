import Link from "next/link";
import { ArrowRight, CheckCircle2, PackageX, TriangleAlert } from "lucide-react";

import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LowStockAlert } from "@/types";

import { ChartCard } from "./chart-card";

interface LowStockAlertsProps {
  alerts: LowStockAlert[];
}

export function LowStockAlerts({ alerts }: LowStockAlertsProps) {
  return (
    <ChartCard
      title="Low stock alerts"
      description="Products at or below their reorder level, most urgent first."
      className="h-full"
      action={
        alerts.length > 0 ? (
          <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-[0.6875rem] font-semibold text-amber-800">
            {alerts.length} to review
          </span>
        ) : undefined
      }
      contentClassName="px-0 pt-2 pb-0"
      footer={
        <Link
          href="/dashboard/inventory"
          className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          Open inventory
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="size-5.5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-foreground">Stock levels look healthy</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Every product is above its reorder level right now. New alerts will appear here and in
            your notifications.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border/70">
          {alerts.slice(0, 5).map((alert) => {
            const out = alert.status === "out_of_stock";
            return (
              <li key={alert.product_id} className="flex items-center gap-3 px-5 py-3 sm:px-6">
                <span
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-lg",
                    out ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700",
                  )}
                >
                  {out ? (
                    <PackageX className="size-4.5" aria-hidden="true" />
                  ) : (
                    <TriangleAlert className="size-4.5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-foreground">{alert.name}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    <span className="font-mono text-[0.6875rem]">{alert.sku}</span> ·{" "}
                    {formatNumber(alert.current_stock)} in stock · reorder at{" "}
                    {formatNumber(alert.low_stock_threshold)}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold",
                    out ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800",
                  )}
                >
                  {out ? "Out of stock" : "Low stock"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </ChartCard>
  );
}
