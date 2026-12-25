import type { Metadata } from "next";

import { DashboardOverview } from "@/features/dashboard/components/dashboard-overview";

export const metadata: Metadata = {
  title: "Business overview",
  description:
    "Key performance indicators, sales trends, expenses, inventory health and sample insights for your business.",
};

export default function DashboardPage() {
  return <DashboardOverview />;
}
