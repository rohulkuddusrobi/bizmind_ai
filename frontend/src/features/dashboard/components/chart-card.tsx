import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface ChartCardProps {
  title: string;
  description?: string;
  /** Optional controls aligned to the top-right (tabs, badges). */
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  footer?: ReactNode;
}

/** Consistent card shell for every dashboard chart and list widget. */
export function ChartCard({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
  footer,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border border-border bg-card shadow-card",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 px-5 pt-5 sm:px-6 sm:pt-6">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold tracking-[-0.01em] text-foreground">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className={cn("min-w-0 flex-1 px-5 pt-4 pb-5 sm:px-6 sm:pb-6", contentClassName)}>
        {children}
      </div>
      {footer && (
        <footer className="border-t border-border/70 px-5 py-3.5 text-xs text-muted-foreground sm:px-6">
          {footer}
        </footer>
      )}
    </section>
  );
}
