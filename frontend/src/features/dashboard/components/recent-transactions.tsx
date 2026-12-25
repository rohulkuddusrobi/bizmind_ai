import Link from "next/link";
import { ArrowRight, ReceiptText } from "lucide-react";

import { formatCurrency, formatDate, PAYMENT_METHOD_LABELS, SALE_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SaleStatus, SaleSummary } from "@/types";

import { ChartCard } from "./chart-card";

interface RecentTransactionsProps {
  transactions: SaleSummary[];
  currency: string;
}

const STATUS_STYLES: Record<SaleStatus, string> = {
  completed: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-800",
  refunded: "bg-slate-100 text-slate-600",
  cancelled: "bg-rose-50 text-rose-700",
};

export function RecentTransactions({ transactions, currency }: RecentTransactionsProps) {
  return (
    <ChartCard
      title="Recent transactions"
      description="The latest sales recorded for this business."
      contentClassName="px-0 pt-3 pb-0"
      action={
        <Link
          href="/dashboard/sales"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-primary underline-offset-4 hover:bg-blue-50 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          View sales
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-muted text-slate-400">
            <ReceiptText className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-foreground">No sales recorded yet</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Once you start recording sales, your latest invoices will show up here.
          </p>
        </div>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="sr-only">Recent sales transactions</caption>
            <thead>
              <tr className="border-y border-border/70 bg-muted/40 text-[0.6875rem] tracking-[0.08em] text-muted-foreground uppercase">
                <th scope="col" className="px-5 py-2.5 font-semibold sm:px-6">Invoice</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Customer</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Date</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Payment</th>
                <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                <th scope="col" className="px-5 py-2.5 text-right font-semibold sm:px-6">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {transactions.map((sale) => (
                <tr key={sale.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-5 py-3.5 whitespace-nowrap sm:px-6">
                    <span className="font-mono text-xs font-medium text-slate-800">
                      {sale.invoice_number}
                    </span>
                    <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">
                      {sale.items_count} item{sale.items_count === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td className="max-w-[200px] px-3 py-3.5">
                    <span className="block truncate text-sm text-slate-800">
                      {sale.customer_name ?? "Walk-in customer"}
                    </span>
                  </td>
                  <td className="px-3 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                    {formatDate(sale.sale_date, "medium")}
                  </td>
                  <td className="px-3 py-3.5 text-xs whitespace-nowrap text-muted-foreground">
                    {PAYMENT_METHOD_LABELS[sale.payment_method] ?? sale.payment_method}
                  </td>
                  <td className="px-3 py-3.5">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold whitespace-nowrap",
                        STATUS_STYLES[sale.status],
                      )}
                    >
                      {SALE_STATUS_LABELS[sale.status] ?? sale.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right text-sm font-semibold whitespace-nowrap text-slate-900 tabular-nums sm:px-6">
                    {formatCurrency(sale.net_amount, { currency, decimals: 0 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </ChartCard>
  );
}
