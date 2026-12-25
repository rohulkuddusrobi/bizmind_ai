import {
  Bell,
  ChartNoAxesCombined,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  ReceiptText,
  Settings,
  ShoppingCart,
  Sparkles,
  Tags,
  UserRound,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/types";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  description: string;
}

export interface DashboardNavSection {
  label: string;
  items: DashboardNavItem[];
}

export const DASHBOARD_NAV: DashboardNavSection[] = [
  {
    label: "Workspace",
    items: [
      {
        label: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        permission: "dashboard:view",
        description: "KPIs, trends, inventory health and recent activity.",
      },
      {
        label: "Products",
        href: "/dashboard/products",
        icon: Package,
        permission: "products:view",
        description: "Product catalogue, pricing, stock levels and SKUs.",
      },
      {
        label: "Categories",
        href: "/dashboard/categories",
        icon: Tags,
        permission: "products:view",
        description: "Organize products into reporting categories.",
      },
      {
        label: "Sales",
        href: "/dashboard/sales",
        icon: ShoppingCart,
        permission: "sales:view",
        description: "Record sales, review history and issue invoices.",
      },
      {
        label: "Expenses",
        href: "/dashboard/expenses",
        icon: ReceiptText,
        permission: "expenses:view",
        description: "Track operating costs and monthly summaries.",
      },
      {
        label: "Inventory",
        href: "/dashboard/inventory",
        icon: Warehouse,
        permission: "inventory:view",
        description: "Stock in, stock out, low-stock alerts and movement history.",
      },
      {
        label: "Data Import",
        href: "/dashboard/import",
        icon: FileSpreadsheet,
        permission: "imports:manage",
        description: "Upload Excel or CSV files, map columns and validate rows.",
      },
    ],
  },
  {
    label: "Intelligence",
    items: [
      {
        label: "Analytics & Reports",
        href: "/dashboard/analytics",
        icon: ChartNoAxesCombined,
        permission: "analytics:view",
        description: "Sales, profit & loss, expenses, products and inventory reports.",
      },
      {
        label: "AI Business Assistant",
        href: "/dashboard/assistant",
        icon: Sparkles,
        permission: "assistant:use",
        description: "Ask business questions in English or Bangla.",
      },
    ],
  },
  {
    label: "Account",
    items: [
      {
        label: "Notifications",
        href: "/dashboard/notifications",
        icon: Bell,
        permission: "notifications:view",
        description: "Low-stock alerts, import results and system updates.",
      },
      {
        label: "Business Settings",
        href: "/dashboard/settings",
        icon: Settings,
        permission: "settings:view",
        description: "Business profile, invoicing, team roles and preferences.",
      },
      {
        label: "User Profile",
        href: "/dashboard/profile",
        icon: UserRound,
        permission: "dashboard:view",
        description: "Your personal details, password and security.",
      },
    ],
  },
];

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = DASHBOARD_NAV.flatMap(
  (section) => section.items,
);

/** Longest-prefix match so nested routes highlight the right sidebar item. */
export function findActiveNavItem(pathname: string): DashboardNavItem | undefined {
  const matches = DASHBOARD_NAV_ITEMS.filter(
    (item) =>
      pathname === item.href ||
      (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)),
  );
  return matches.sort((a, b) => b.href.length - a.href.length)[0];
}
