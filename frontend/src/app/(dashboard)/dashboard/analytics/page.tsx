import type { Metadata } from "next";

import { ChartNoAxesCombined } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Analytics & reports",
  description: "Sales, profit & loss, expense, product performance and inventory reports.",
};

export default function AnalyticsPage() {
  return (
    <ModulePlaceholder
      icon={ChartNoAxesCombined}
      eyebrow="Intelligence · Analytics"
      title="Analytics & reports"
      description="Turn day-to-day records into structured reports you can review, compare and share with your team or accountant."
      capabilities={[
        {
          title: "Sales report",
          detail: "Revenue, orders and average order value by day, week or month with a chart and totals.",
        },
        {
          title: "Profit & loss",
          detail: "Revenue minus cost of goods and operating expenses to see real net profit for a period.",
        },
        {
          title: "Expense report",
          detail: "Breakdown by category and month to see where money is going.",
        },
        {
          title: "Product & inventory reports",
          detail: "Best-selling products, slow movers, stock value and low-stock exposure.",
        },
      ]}
      dataNote="The uniform report response shape, report endpoints and the Dashboard overview are already defined. Full report screens and PDF/Excel export arrive in the Analytics milestone."
    />
  );
}
