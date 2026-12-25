"use client";

import { formatCurrency, formatNumber } from "@/lib/format";

export interface ChartTooltipEntry {
  name?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  /** Injected by Recharts at runtime. */
  active?: boolean;
  payload?: ReadonlyArray<ChartTooltipEntry>;
  label?: string | number;
  currency?: string;
  /** "currency" formats values with the business currency; "number" plain. */
  valueType?: "currency" | "number";
  /** Optional explicit label mapping. */
  labelMap?: Record<string, string>;
}

/**
 * Shared tooltip body for all dashboard charts. Typed with its own props so it
 * can be passed directly as `content={<ChartTooltip />}` to Recharts 3.
 */
export function ChartTooltip({
  active,
  payload,
  label,
  currency = "BDT",
  valueType = "currency",
  labelMap,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const rawLabel = label === undefined || label === null ? "" : String(label);
  const heading = labelMap?.[rawLabel] ?? rawLabel;

  return (
    <div className="min-w-[168px] rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-float backdrop-blur">
      {heading && (
        <p className="mb-2 text-[0.6875rem] font-semibold tracking-wide text-slate-500 uppercase">
          {heading}
        </p>
      )}
      <ul className="space-y-1.5">
        {payload.map((entry, index) => {
          const numeric = typeof entry.value === "number" ? entry.value : Number(entry.value ?? 0);
          const display =
            valueType === "currency"
              ? formatCurrency(numeric, { currency, decimals: 0 })
              : formatNumber(numeric);
          return (
            <li
              key={`${String(entry.dataKey ?? entry.name ?? index)}-${index}`}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="flex items-center gap-1.5 text-slate-600">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color ?? "var(--chart-1)" }}
                  aria-hidden="true"
                />
                {String(entry.name ?? entry.dataKey ?? "Value")}
              </span>
              <span className="font-semibold tabular-nums text-slate-900">{display}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Compact legend-style formatter for axis ticks that show currency in lakhs. */
export function formatCompactAxis(value: number, currency = "BDT"): string {
  return formatCurrency(value, { currency, compact: true });
}
