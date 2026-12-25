import Link from "next/link";
import { ArrowLeft, Check, Construction, ShieldAlert, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ModulePlaceholderProps {
  icon: LucideIcon;
  title: string;
  description: string;
  /** Short label shown above the title, e.g. "Products & categories". */
  eyebrow: string;
  capabilities: { title: string; detail: string }[];
  /** Optional note about what is already prepared for this module. */
  dataNote?: string;
  /** Rendered instead of the module plan when the current role lacks access. */
  accessNotice?: string;
}

/**
 * Honest "coming in the next milestone" screen for modules whose screens are
 * not built yet. It never shows fake records or inactive primary actions.
 */
export function ModulePlaceholder({
  icon: Icon,
  title,
  description,
  eyebrow,
  capabilities,
  dataNote,
  accessNotice,
}: ModulePlaceholderProps) {
  if (accessNotice) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-card">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <ShieldAlert className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-heading text-2xl font-bold tracking-[-0.025em] text-foreground">
            {title} is restricted
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {accessNotice}
          </p>
          <Button asChild variant="outline" size="lg" className="mt-6 h-11">
            <Link href="/dashboard">
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to overview
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="border-b border-border bg-muted/40 px-6 py-7 sm:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  {eyebrow}
                </p>
                <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[1.75rem]">
                  {title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <Construction className="size-3.5" aria-hidden="true" />
              Next milestone
            </span>
          </div>
        </div>

        <div className="px-6 py-7 sm:px-8">
          <h2 className="font-heading text-sm font-semibold tracking-wide text-foreground">
            What this module will include
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {capabilities.map((capability) => (
              <li
                key={capability.title}
                className="flex items-start gap-3 rounded-xl border border-border/80 bg-background/60 p-4"
              >
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{capability.title}</p>
                  <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
                    {capability.detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          {dataNote && (
            <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3.5 text-[0.8125rem] leading-relaxed text-blue-950">
              {dataNote}
            </div>
          )}

          <div className={cn("mt-7 flex flex-col gap-3 sm:flex-row sm:items-center")}>
            <Button asChild size="lg" className="h-11 sm:w-auto">
              <Link href="/dashboard">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to overview
              </Link>
            </Button>
            <p className="text-xs leading-relaxed text-muted-foreground">
              The API contract and data model for this module are already documented; the screen
              arrives in a later milestone.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
