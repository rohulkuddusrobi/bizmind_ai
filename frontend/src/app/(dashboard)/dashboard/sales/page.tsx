import type { Metadata } from "next";

import { ShoppingCart } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Sales",
  description: "Record sales, review sales history and issue invoices.",
};

export default function SalesPage() {
  return (
    <ModulePlaceholder
      icon={ShoppingCart}
      eyebrow="Workspace · Sales"
      title="Sales & invoices"
      description="Record sales as they happen, review invoice history and understand which payment methods your customers prefer."
      capabilities={[
        {
          title: "Record a sale",
          detail: "Add multiple products to an invoice with automatic totals, optional discount and payment method.",
        },
        {
          title: "Automatic stock deduction",
          detail: "Completed sales reduce product stock and write a stock movement in the same transaction.",
        },
        {
          title: "Sales history",
          detail: "Filter by date range, status, payment method or customer and open an invoice for details.",
        },
        {
          title: "Refunds & invoice PDFs",
          detail: "Mark a sale as refunded, restoring stock, and download a branded invoice when the backend is live.",
        },
      ]}
      dataNote="The summary on the Overview page already follows the sale and sale-item models defined for this module. Full CRUD screens arrive in the Sales milestone."
    />
  );
}
