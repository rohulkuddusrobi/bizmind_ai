import type { BusinessRole, Permission } from "@/types";

/**
 * UI permission matrix. This decides which navigation items and actions are
 * shown for a membership role. It is NOT an authorization boundary: the Django
 * backend must validate membership, role and object ownership on every request.
 */
export const ROLE_PERMISSIONS: Record<BusinessRole, readonly Permission[]> = {
  owner: [
    "dashboard:view",
    "products:view",
    "products:manage",
    "categories:manage",
    "sales:view",
    "sales:manage",
    "expenses:view",
    "expenses:manage",
    "inventory:view",
    "inventory:manage",
    "imports:manage",
    "analytics:view",
    "assistant:use",
    "notifications:view",
    "settings:view",
    "settings:manage",
    "members:manage",
  ],
  manager: [
    "dashboard:view",
    "products:view",
    "products:manage",
    "categories:manage",
    "sales:view",
    "sales:manage",
    "expenses:view",
    "expenses:manage",
    "inventory:view",
    "inventory:manage",
    "imports:manage",
    "analytics:view",
    "assistant:use",
    "notifications:view",
  ],
  staff: [
    "dashboard:view",
    "products:view",
    "sales:view",
    "sales:manage",
    "inventory:view",
    "inventory:manage",
    "assistant:use",
    "notifications:view",
  ],
  viewer: [
    "dashboard:view",
    "products:view",
    "sales:view",
    "expenses:view",
    "inventory:view",
    "analytics:view",
    "assistant:use",
    "notifications:view",
  ],
};

export const ROLE_LABELS: Record<BusinessRole, string> = {
  owner: "Owner",
  manager: "Manager",
  staff: "Staff",
  viewer: "Viewer",
};

export const ROLE_DESCRIPTIONS: Record<BusinessRole, string> = {
  owner: "Full access, including business settings and team management.",
  manager: "Runs day-to-day operations, imports and reports. No business settings.",
  staff: "Records sales and stock movements, and uses the assistant.",
  viewer: "Read-only access to dashboards, reports and records.",
};

export function hasPermission(
  role: BusinessRole | null | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}
