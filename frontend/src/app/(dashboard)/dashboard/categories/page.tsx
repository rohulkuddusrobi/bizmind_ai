import type { Metadata } from "next";

import { Tags } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Categories",
  description: "Organize products into categories for clearer sales and profit reporting.",
};

export default function CategoriesPage() {
  return (
    <ModulePlaceholder
      icon={Tags}
      eyebrow="Workspace · Categories"
      title="Product categories"
      description="Categories group your products for reports such as sales by category, stock value and top performers."
      capabilities={[
        {
          title: "Category list with usage",
          detail: "See how many products belong to each category and the revenue it contributes.",
        },
        {
          title: "Create, rename & reorder",
          detail: "Keep category names aligned with how you actually organize stock in the shop.",
        },
        {
          title: "Safe delete",
          detail: "Products in a deleted category move to Uncategorized rather than disappearing.",
        },
      ]}
      dataNote="The category model, API endpoints and Oracle table design are documented. The screen is planned for the Products & Inventory milestone."
    />
  );
}
