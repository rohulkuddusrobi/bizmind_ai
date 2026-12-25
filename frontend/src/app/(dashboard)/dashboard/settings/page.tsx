import type { Metadata } from "next";

import { SettingsPlaceholder } from "@/features/dashboard/components/settings-placeholder";

export const metadata: Metadata = {
  title: "Business settings",
  description: "Business profile, invoicing, team roles and workspace preferences.",
};

export default function SettingsPage() {
  return <SettingsPlaceholder />;
}
