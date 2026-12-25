"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Globe, Loader2, LogOut, Settings, UserRound } from "lucide-react";
import { toast } from "sonner";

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
import { getErrorMessage } from "@/lib/api-error";
import { getInitials } from "@/lib/format";
import { authService } from "@/services";

export function UserMenu() {
  const router = useRouter();
  const { user, activeBusiness, role, can } = useBusiness();
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await authService.logout();
      toast.success("Signed out", {
        description: "You have been signed out of the preview workspace.",
      });
    } catch (error) {
      toast.error("Sign out had a problem", { description: getErrorMessage(error) });
    } finally {
      setSigningOut(false);
    }
    router.push("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="flex items-center gap-2 rounded-full p-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:gap-2.5 sm:pr-2"
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-900 font-heading text-[0.6875rem] font-bold text-white"
          >
            {getInitials(user.full_name)}
          </span>
          <span className="hidden min-w-0 text-left md:block">
            <span className="block max-w-[140px] truncate text-[0.8125rem] leading-tight font-semibold text-slate-900">
              {user.full_name}
            </span>
            <span className="mt-0.5 block text-[0.6875rem] leading-tight text-slate-500">
              {role ? ROLE_LABELS[role] : "Member"}
            </span>
          </span>
          <ChevronDown className="hidden size-4 text-slate-400 md:block" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={10} className="w-64 p-1.5">
        <DropdownMenuLabel className="px-2 py-2">
          <span className="block truncate text-sm font-semibold text-slate-900">
            {user.full_name}
          </span>
          <span className="mt-0.5 block truncate text-xs font-normal text-slate-500">
            {user.email}
          </span>
        </DropdownMenuLabel>
        {activeBusiness && role && (
          <p className="mx-2 mb-1.5 rounded-lg bg-muted px-2.5 py-1.5 text-[0.6875rem] leading-relaxed text-slate-600">
            {ROLE_LABELS[role]} at{" "}
            <span className="font-semibold text-slate-800">{activeBusiness.name}</span>
          </p>
        )}
        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="cursor-pointer gap-2.5 rounded-lg px-2 py-2"
          onSelect={() => router.push("/dashboard/profile")}
        >
          <UserRound className="size-4 text-slate-500" aria-hidden="true" />
          User profile
        </DropdownMenuItem>

        {can("settings:view") && (
          <DropdownMenuItem
            className="cursor-pointer gap-2.5 rounded-lg px-2 py-2"
            onSelect={() => router.push("/dashboard/settings")}
          >
            <Settings className="size-4 text-slate-500" aria-hidden="true" />
            Business settings
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          className="cursor-pointer gap-2.5 rounded-lg px-2 py-2"
          onSelect={() => router.push("/")}
        >
          <Globe className="size-4 text-slate-500" aria-hidden="true" />
          Back to website
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={signingOut}
          className="cursor-pointer gap-2.5 rounded-lg px-2 py-2"
          onSelect={(event) => {
            event.preventDefault();
            void handleSignOut();
          }}
        >
          {signingOut ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogOut className="size-4" aria-hidden="true" />
          )}
          {signingOut ? "Signing out…" : "Sign out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
