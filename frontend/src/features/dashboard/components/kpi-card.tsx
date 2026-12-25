import { ArrowDownRight, ArrowUpRight, Minus, type LucideIcon } from "lucide-react";

import { formatCurrency, formatNumber, formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { KpiMetric } from "@/types";

interface KpiCardProps {
  label: string;
  metric: KpiMetric;
  icon: LucideIcon;
  format: "currency" | "number";
  currency?: string;
  tone?: "revenue" | "profit" | "expenses" | "orders" | "stock";
  /**
   * When true, an upward change is shown in green; when false (e.g. expenses),
   * an upward change is shown in amber as something to watch.
   */
  upIsGood?: boolean;
  /** Hide the trend pill when the metric is a point-in-time count (stock). */
  showTrend?: boolean;
}

const ICON_TONES: Record<NonNullable<KpiCardProps["tone"]>, string> = {
  revenue: "bg-blue-50 text-blue-600",
  profit: "bg-emerald-50 text-emerald-600",
  expenses: "bg-amber-50 text-amber-700",
  orders: "bg-violet-50 text-violet-600",
  stock: "bg-sky-50 text-sky-600",
};

export function KpiCard({
  label,
  metric,
  icon: Icon,
  format,
  currency = "BDT",
  tone: iconTone = "revenue",
  upIsGood = true,
  showTrend = true,
}: KpiCardProps) {
  const numeric = Number(metric.value);
  const display =
    format === "currency"
      ? formatCurrency(metric.value, { currency, decimals: 0 })
      : formatNumber(metric.value, { decimals: 0 });

  const isUp = metric.trend === "up";
  const isDown = metric.trend === "down";
  const flat = metric.trend === "flat" || metric.change_percent === 0;

  const tone =
    flat || !showTrend
      ? "bg-muted text-muted-foreground"
      : (isUp && upIsGood) || (isDown && !upIsGood)
        ? "bg-emerald-50 text-emerald-700"
        : "bg-amber-50 text-amber-700";

  const TrendIcon = flat ? Minus : isUp ? ArrowUpRight : ArrowDownRight;

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", ICON_TONES[iconTone])}>
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <h3 className="truncate text-[0.8125rem] font-medium text-muted-foreground">{label}</h3>
        </div>
        {showTrend && (
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold tabular-nums",
              tone,
            )}
            title={`${formatPercent(metric.change_percent, { signed: true })} ${metric.comparison_label}`}
          >
            <TrendIcon className="size-3" aria-hidden="true" />
            {flat ? "0%" : formatPercent(Math.abs(metric.change_percent), { decimals: 1 })}
          </span>
        )}
      </div>

      <p
        className={cn(
          "mt-4 font-heading text-[1.65rem] leading-none font-bold tracking-[-0.03em] tabular-nums text-foreground",
          numeric < 0 && "text-rose-600",
        )}
      >
        {display}
      </p>

      <p className="mt-2 text-xs leading-snug text-muted-foreground">
        {showTrend ? (
          <>
            {flat ? (
              "No change"
            ) : (
              <span className="font-semibold text-slate-700">
                {formatPercent(metric.change_percent, { signed: true })}
              </span>
            )}{" "}
            {metric.comparison_label}
          </>
        ) : (
          metric.comparison_label
        )}
      </p>

      {metric.hint && (
        <p className="mt-1 text-xs leading-snug text-muted-foreground/90">{metric.hint}</p>
      )}
    </article>
  );
}
