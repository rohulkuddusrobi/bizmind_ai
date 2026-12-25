import type { Metadata } from "next";

import { FileSpreadsheet } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Data import",
  description: "Upload Excel or CSV files, map columns and validate rows before importing.",
};

export default function ImportPage() {
  return (
    <ModulePlaceholder
      icon={FileSpreadsheet}
      eyebrow="Workspace · Data import"
      title="Import from Excel or CSV"
      description="Bring your existing product, sales and expense spreadsheets into BizMind AI through a guided, validated import."
      capabilities={[
        {
          title: "Upload & preview",
          detail: "Drag in an .xlsx or .csv file and see the first rows before anything is saved.",
        },
        {
          title: "Column mapping",
          detail: "Match your spreadsheet columns to BizMind fields with auto-suggestions where names are similar.",
        },
        {
          title: "Row-level validation",
          detail: "Invalid rows are flagged with a reason so you can fix the file or skip them safely.",
        },
        {
          title: "Import history",
          detail: "Review past import jobs, how many rows succeeded and download an error report.",
        },
      ]}
      dataNote="Import job and row-status types, endpoints and the Oracle schema are documented. The importer is scheduled for the Data Import milestone."
    />
  );
}
