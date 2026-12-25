import type { Metadata } from "next";

import { Bell } from "lucide-react";

import { ModulePlaceholder } from "@/features/dashboard/components/module-placeholder";

export const metadata: Metadata = {
  title: "Notifications",
  description: "Low-stock alerts, import results and system updates for your business.",
};

export default function NotificationsPage() {
  return (
    <ModulePlaceholder
      icon={Bell}
      eyebrow="Account · Notifications"
      title="Notifications"
      description="A full history of low-stock alerts, completed imports and other updates for the active business. The bell in the header already shows recent items."
      capabilities={[
        {
          title: "All notifications list",
          detail: "Filter by unread status or notification type and mark individual items as read.",
        },
        {
          title: "Mark all as read",
          detail: "Clear the unread badge for the active business in one click — available now from the header bell.",
        },
        {
          title: "Notification preferences",
          detail: "Choose which events create in-app alerts for each business when settings are live.",
        },
      ]}
      dataNote="The notification endpoints and preview mock already exist; this dedicated page will reuse them with pagination and filters."
    />
  );
}
