"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useBusiness } from "@/features/business/business-provider";

import { DesktopSidebar } from "./dashboard-sidebar";
import { DashboardTopbar } from "./dashboard-topbar";

function WorkspaceLoading() {
  return (
    <div
      className="mx-auto w-full max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
      aria-busy="true"
      aria-label="Loading your workspace"
    >
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="rounded-2xl border border-border bg-card p-5 shadow-card">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="mt-4 h-7 w-32" />
            <Skeleton className="mt-3 h-3 w-40" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-[340px] rounded-2xl lg:col-span-2" />
        <Skeleton className="h-[340px] rounded-2xl" />
      </div>
    </div>
  );
}

function WorkspaceError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-card">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-xl font-bold tracking-[-0.02em] text-slate-900">
          We could not load your workspace
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>
        <Button type="button" size="lg" className="mt-6 h-11" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" />
          Try again
        </Button>
      </div>
    </div>
  );
}

function NoBusinessState() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-card">
        <h1 className="font-heading text-xl font-bold tracking-[-0.02em] text-slate-900">
          No business is linked to this account yet
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Ask an owner to invite you to their business, or create a new business once the backend is
          connected. Preview accounts have access to the sample businesses automatically.
        </p>
        <Button asChild size="lg" variant="outline" className="mt-6 h-11">
          <Link href="/">Back to website</Link>
        </Button>
      </div>
    </div>
  );
}

/**
 * Authenticated workspace frame. Resolves the active business membership first
 * so the sidebar, switcher and every page below always render for a valid
 * tenant context.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  const { status, error, reload, activeBusinessId, memberships } = useBusiness();

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background">
        <WorkspaceLoading />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-background">
        <WorkspaceError
          message={error ?? "An unexpected error occurred while loading your account."}
          onRetry={reload}
        />
      </div>
    );
  }

  if (!activeBusinessId && memberships.length === 0) {
    return (
      <div className="min-h-screen bg-background">
        <NoBusinessState />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
      >
        Skip to main content
      </a>
      <DesktopSidebar />
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[268px]">
        <DashboardTopbar />
        <main id="dashboard-main" className="min-w-0 flex-1">
          {children}
        </main>
        <footer className="border-t border-border/70 px-4 py-4 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
          BizMind AI preview workspace · Sample data only · Not connected to a backend yet
        </footer>
      </div>
    </div>
  );
}
