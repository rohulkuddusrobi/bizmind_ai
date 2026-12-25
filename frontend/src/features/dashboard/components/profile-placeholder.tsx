"use client";

import Link from "next/link";
import { ArrowLeft, Check, KeyRound, ShieldCheck, UserRound } from "lucide-react";

import { BusinessAvatar, businessTypeLabel } from "@/components/shared/business-avatar";
import { Button } from "@/components/ui/button";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/config/permissions";
import { useBusiness } from "@/features/business/business-provider";
import { formatDate } from "@/lib/format";

const PLANNED = [
  {
    title: "Edit your profile",
    detail: "Update your full name, phone number and profile photo.",
  },
  {
    title: "Change password",
    detail: "Choose a new password after confirming your current one.",
  },
  {
    title: "Active sessions",
    detail: "Review signed-in devices and sign out of sessions you no longer use.",
  },
];

export function ProfilePlaceholder() {
  const { user, memberships, role } = useBusiness();

  if (!user) return null;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="mb-6">
        <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          Account · Profile
        </p>
        <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[1.75rem]">
          Your profile
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Personal details for your BizMind AI account. These follow you across every business you
          belong to; your role is set separately for each business.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
          <div className="flex items-center gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-slate-900 font-heading text-lg font-bold text-white">
              {user.full_name
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0).toUpperCase())
                .join("")}
            </span>
            <div className="min-w-0">
              <p className="truncate font-heading text-lg font-bold tracking-[-0.02em] text-foreground">
                {user.full_name}
              </p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <dl className="mt-6 divide-y divide-border/70 border-t border-border/70 text-sm">
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Full name</dt>
              <dd className="font-medium text-foreground">{user.full_name}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Email</dt>
              <dd className="truncate font-medium text-foreground">{user.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Phone</dt>
              <dd className="font-medium text-foreground">{user.phone ?? "Not added yet"}</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3">
              <dt className="text-muted-foreground">Member since</dt>
              <dd className="font-medium text-foreground">{formatDate(user.created_at, "medium")}</dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 rounded-xl bg-muted/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            <UserRound className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            Profile editing is not available in the preview yet. Once the backend is connected, name,
            phone and password changes are saved through the account endpoints.
          </p>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
              <ShieldCheck className="size-4.5 text-primary" aria-hidden="true" />
              Business access
            </h2>
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
              Each membership grants a role inside one business.
              {role ? ` You are currently viewing a business as ${ROLE_LABELS[role]}.` : ""}
            </p>
            <ul className="mt-4 space-y-3">
              {memberships.map((membership) => (
                <li
                  key={membership.id}
                  className="flex items-center gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5"
                >
                  <BusinessAvatar business={membership.business} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {membership.business.name}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {businessTypeLabel(membership.business.business_type)} ·{" "}
                      {ROLE_DESCRIPTIONS[membership.role]}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-white px-2.5 py-0.5 text-[0.6875rem] font-semibold text-slate-600">
                    {ROLE_LABELS[membership.role]}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-card">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold text-foreground">
              <KeyRound className="size-4.5 text-primary" aria-hidden="true" />
              Coming next
            </h2>
            <ul className="mt-4 space-y-3">
              {PLANNED.map((item) => (
                <li key={item.title} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline" size="lg" className="mt-5 h-11">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to overview
              </Link>
            </Button>
          </section>
        </div>
      </div>
    </div>
  );
}
