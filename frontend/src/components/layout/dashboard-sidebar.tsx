"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";

import { Brand } from "@/components/shared/brand";
import { BusinessAvatar, businessTypeLabel } from "@/components/shared/business-avatar";
import { DASHBOARD_NAV, findActiveNavItem } from "@/config/navigation";
import { ROLE_LABELS } from "@/config/permissions";
import { useBusiness } from "@/features/business/business-provider";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  /** Called after a navigation link is activated (used to close the mobile sheet). */
  onNavigate?: () => void;
}

/** Shared sidebar body used by both the fixed desktop sidebar and mobile sheet. */
export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();
  const { activeBusiness, role, can } = useBusiness();
  const activeItem = findActiveNavItem(pathname);

  return (
    <div className="flex h-full min-h-0 flex-col bg-sidebar">
      <div className="flex h-16 shrink-0 items-center border-b border-sidebar-border px-5">
        <Brand href="/dashboard" />
      </div>

      {activeBusiness && role && (
        <div className="mx-4 mt-4 flex items-center gap-3 rounded-xl border border-sidebar-border bg-muted/60 p-3">
          <BusinessAvatar business={activeBusiness} className="size-9" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8125rem] leading-tight font-semibold text-slate-900">
              {activeBusiness.name}
            </p>
            <p className="mt-0.5 truncate text-[0.6875rem] leading-tight text-slate-500">
              {businessTypeLabel(activeBusiness.business_type)}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-sidebar-border bg-white px-2 py-0.5 text-[0.625rem] font-semibold text-slate-600">
            {ROLE_LABELS[role]}
          </span>
        </div>
      )}

      <nav aria-label="Dashboard" className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {DASHBOARD_NAV.map((section) => {
          const items = section.items.filter((item) => can(item.permission));
          if (items.length === 0) return null;

          return (
            <div key={section.label} className="mb-5 last:mb-0">
              <p className="px-3 pb-2 text-[0.6875rem] font-semibold tracking-[0.14em] text-slate-400 uppercase">
                {section.label}
              </p>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const active = activeItem?.href === item.href;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                          active
                            ? "bg-accent font-semibold text-accent-foreground"
                            : "text-sidebar-foreground hover:bg-muted hover:text-slate-900",
                        )}
                      >
                        <item.icon
                          className={cn(
                            "size-[1.1rem] shrink-0 transition-colors",
                            active
                              ? "text-primary"
                              : "text-slate-400 group-hover:text-slate-600",
                          )}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="shrink-0 space-y-3 border-t border-sidebar-border p-4">
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <span className="size-1.5 rounded-full bg-amber-500" aria-hidden="true" />
            Preview data
          </p>
          <p className="mt-1 text-[0.6875rem] leading-relaxed text-amber-800/90">
            Numbers come from sample records until the backend is connected.
          </p>
        </div>
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-muted hover:text-slate-800 focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          Back to website
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

/** Fixed left sidebar shown from the `lg` breakpoint up. */
export function DesktopSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[268px] border-r border-sidebar-border shadow-[1px_0_0_0_rgb(15_23_42_/_0.02)] lg:block">
      <SidebarNav />
    </aside>
  );
}
