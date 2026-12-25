"use client";

import { Settings } from "lucide-react";

import { useBusiness } from "@/features/business/business-provider";

import { ModulePlaceholder } from "./module-placeholder";

/**
 * Business Settings is owner-only in the UI permission matrix. The check here
 * hides the screen for other roles; the backend still enforces this on every
 * settings endpoint.
 */
export function SettingsPlaceholder() {
  const { can, activeBusiness } = useBusiness();

  if (!can("settings:view")) {
    return (
      <ModulePlaceholder
        eyebrow="Account · Settings"
        title="Business settings"
        icon={Settings}
        description=""
        capabilities={[]}
        accessNotice={`Only the owner of ${activeBusiness?.name ?? "this business"} can view or change business settings, invoicing and team roles. Your current role does not include access. If you need a change, ask the owner of the business.`}
      />
    );
  }

  return (
    <ModulePlaceholder
      eyebrow="Account · Settings"
      title="Business settings"
      icon={Settings}
      description="Control how the active business appears on invoices, who can access it and how stock alerts behave."
      capabilities={[
        {
          title: "Business profile",
          detail: "Name, business type, phone, address, logo and default currency.",
        },
        {
          title: "Invoicing preferences",
          detail: "Invoice number prefix and the details printed on customer invoices.",
        },
        {
          title: "Team & roles",
          detail: "Invite managers, staff or viewers, change their role or remove access. Owner-only.",
        },
        {
          title: "Stock & notification rules",
          detail: "Default low-stock threshold applied to new products and alert preferences.",
        },
      ]}
      dataNote="Owner-only access is enforced in this preview. Team and settings data are served by the business endpoints defined in API_CONTRACT.md once the backend is connected."
    />
  );
}
