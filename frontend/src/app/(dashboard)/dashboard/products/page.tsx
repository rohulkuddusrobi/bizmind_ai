import type { Metadata } from "next";

import { Package } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Products",
  description: "Manage your product catalogue, pricing, SKUs and stock levels.",
};

export default function ProductsPage() {
  return (
    <ModulePlaceholder
      icon={Package}
      eyebrow="Workspace · Products"
      title="Products & catalogue"
      description="Every product in the active business will live here: names, SKUs, categories, prices, cost and live stock levels."
      capabilities={[
        {
          title: "Searchable product table",
          detail: "Filter by category, stock status or supplier and sort by price, stock or name.",
        },
        {
          title: "Create & edit products",
          detail: "Add variants such as size or weight, set selling and purchase prices, and reorder levels.",
        },
        {
          title: "Category assignment",
          detail: "Attach each product to a reporting category so sales and profit reports stay meaningful.",
        },
        {
          title: "Stock status badges",
          detail: "Spot in-stock, low-stock and out-of-stock items at a glance with one-click restock.",
        },
      ]}
      dataNote="Prepared for this module: product, category and stock-level types, Zod validation rules, API endpoints and the planned Oracle tables. In preview mode these screens are not active yet, so no sample product list is shown here."
    />
  );
}
