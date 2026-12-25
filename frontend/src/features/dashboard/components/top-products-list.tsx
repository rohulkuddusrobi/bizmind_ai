import { PackageSearch } from "lucide-react";

import { formatCurrency, formatNumber } from "@/lib/format";
import type { TopProduct } from "@/types";

import { ChartCard } from "./chart-card";

interface TopProductsListProps {
  products: TopProduct[];
  currency: string;
}

export function TopProductsList({ products, currency }: TopProductsListProps) {
  const top = products.slice(0, 5);
  const maxShare = Math.max(...top.map((product) => product.share_percent), 1);

  return (
    <ChartCard
      title="Top products"
      description="Best sellers by revenue in the selected range."
      className="h-full"
    >
      {top.length === 0 ? (
        <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 text-center">
          <PackageSearch className="size-6 text-slate-300" aria-hidden="true" />
          <p className="mt-2 text-sm text-muted-foreground">
            No product sales recorded in this range yet.
          </p>
        </div>
      ) : (
        <ol className="space-y-4">
          {top.map((product, index) => (
            <li key={product.product_id}>
              <div className="flex items-start gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted font-heading text-xs font-bold text-slate-600 tabular-nums">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-sm font-semibold text-foreground">{product.name}</p>
                    <p className="shrink-0 text-sm font-semibold text-foreground tabular-nums">
                      {formatCurrency(product.revenue, { currency, decimals: 0 })}
                    </p>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                    <span className="truncate font-mono text-[0.6875rem]">{product.sku}</span>
                    <span className="shrink-0 tabular-nums">
                      {formatNumber(product.units_sold)} sold · {product.share_percent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[var(--chart-1)]"
                      style={{ width: `${Math.max(4, Math.min(100, (product.share_percent / maxShare) * 100))}%` }}
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </ChartCard>
  );
}
