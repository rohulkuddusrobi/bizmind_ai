import type { Metadata } from "next";

import { ReceiptText } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Expenses",
  description: "Track operating costs and review monthly expense summaries.",
};

export default function ExpensesPage() {
  return (
    <ModulePlaceholder
      icon={ReceiptText}
      eyebrow="Workspace · Expenses"
      title="Expense tracking"
      description="Keep rent, salaries, transport, packaging and other operating costs in one place so profit figures are accurate."
      capabilities={[
        {
          title: "Log an expense",
          detail: "Choose an expense category, amount, date and optional note or receipt reference.",
        },
        {
          title: "Manage expense categories",
          detail: "Start with sensible defaults such as rent, utilities, salaries and transport, then adjust to your shop.",
        },
        {
          title: "Monthly summaries",
          detail: "Compare expenses over time and see which categories are growing fastest.",
        },
        {
          title: "Attach documentation",
          detail: "Link receipts or reference numbers for easier reconciliation at the end of the month.",
        },
      ]}
      dataNote="Expense and expense-category types, endpoints and the Oracle schema are documented. The screen arrives in the Expenses milestone."
    />
  );
}
