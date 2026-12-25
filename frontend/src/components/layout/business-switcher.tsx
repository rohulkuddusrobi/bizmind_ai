"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { BusinessAvatar, businessTypeLabel } from "@/components/shared/business-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABELS } from "@/config/permissions";
import { useBusiness } from "@/features/business/business-provider";

/**
 * Shows the active business and lets the user switch between the businesses
 * they belong to. Switching only changes which tenant-scoped endpoints the
 * frontend calls — the backend re-checks membership on every request.
 */
export function BusinessSwitcher() {
  const { memberships, activeBusiness, role, switchBusiness } = useBusiness();

  if (!activeBusiness || !role) return null;

  const content = (
    <>
      <BusinessAvatar business={activeBusiness} className="size-7 rounded-md text-[0.6875rem]" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.8125rem] leading-tight font-semibold text-slate-900">
          {activeBusiness.name}
        </span>
        <span className="mt-0.5 block truncate text-[0.6875rem] leading-tight text-slate-500">
          {businessTypeLabel(activeBusiness.business_type)} · {ROLE_LABELS[role]}
        </span>
      </span>
    </>
  );

  const triggerClasses =
    "flex h-10 max-w-[220px] items-center gap-2.5 rounded-xl border border-border bg-card px-2.5 text-left shadow-card transition-colors outline-none hover:border-primary/25 hover:bg-accent/50 focus-visible:ring-3 focus-visible:ring-ring/40 sm:max-w-[280px]";

  if (memberships.length <= 1) {
    return (
      <div className={triggerClasses} aria-label={`Active business: ${activeBusiness.name}`}>
        {content}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={triggerClasses} aria-label="Switch business">
          {content}
          <ChevronsUpDown className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-[302px] max-w-[calc(100vw-1.5rem)] p-1.5"
      >
        <DropdownMenuLabel className="px-2 pt-1.5 pb-1 text-[0.6875rem] tracking-[0.12em] uppercase">
          Your businesses
        </DropdownMenuLabel>
        {memberships.map((membership) => {
          const active = membership.business_id === activeBusiness.id;
          return (
            <DropdownMenuItem
              key={membership.id}
              onSelect={() => {
                if (active) return;
                switchBusiness(membership.business_id);
                toast.success(`Switched to ${membership.business.name}`, {
                  description: `You are viewing this workspace as ${ROLE_LABELS[membership.role]}.`,
                });
              }}
              className="cursor-pointer gap-3 rounded-lg px-2 py-2.5"
            >
              <BusinessAvatar business={membership.business} className="size-9" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {membership.business.name}
                </span>
                <span className="mt-0.5 block truncate text-xs font-normal text-slate-500">
                  {businessTypeLabel(membership.business.business_type)} ·{" "}
                  {membership.business.currency} · {ROLE_LABELS[membership.role]}
                </span>
              </span>
              {active && <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-[0.6875rem] leading-relaxed text-slate-500">
          Each business keeps its own products, sales, team and settings.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
