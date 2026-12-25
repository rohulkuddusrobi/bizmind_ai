import type { Metadata } from "next";

import { Warehouse } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Inventory",
  description: "Track stock in, stock out, low-stock alerts and movement history.",
};

export default function InventoryPage() {
  return (
    <ModulePlaceholder
      icon={Warehouse}
      eyebrow="Workspace · Inventory"
      title="Inventory & stock movements"
      description="Know exactly what is on your shelves, what is running low and why stock levels changed."
      capabilities={[
        {
          title: "Live stock levels",
          detail: "See current stock, reorder thresholds and stock value for every product in one table.",
        },
        {
          title: "Stock in, out & adjustments",
          detail: "Record purchases, returns, damage or count corrections with an optional note.",
        },
        {
          title: "Movement history",
          detail: "A full audit trail linking each movement to a sale, import or manual adjustment.",
        },
        {
          title: "Low-stock alerts",
          detail: "Products at or below their threshold surface here and in the notification bell.",
        },
      ]}
      dataNote="Stock levels are calculated from products and stock movements; sales and imports will write movements automatically. The screen arrives in the Inventory milestone."
    />
  );
}
