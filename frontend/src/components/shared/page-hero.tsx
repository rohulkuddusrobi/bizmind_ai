import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PageHeroProps {
  eyebrow: string;
  title: ReactNode;
  description: string;
  children?: ReactNode;
  align?: "left" | "center";
  className?: string;
}

/** Shared hero band for inner public pages (About, Features, Pricing, Contact). */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
  align = "left",
  className,
}: PageHeroProps) {
  return (
    <section className={cn("relative overflow-hidden border-b border-slate-200/70 bg-white", className)}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="bg-dot-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="absolute -top-32 right-[-8%] size-[420px] rounded-full bg-blue-100/70 blur-3xl" />
      </div>
      <div
        className={cn(
          "relative mx-auto w-full max-w-7xl px-4 pt-14 pb-14 sm:px-6 sm:pt-20 sm:pb-16 lg:px-8",
          align === "center" && "text-center",
        )}
      >
        <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">{eyebrow}</p>
          <h1 className="mt-4 font-heading text-[2.25rem] leading-[1.1] font-bold tracking-[-0.035em] text-slate-900 text-balance sm:text-5xl">
            {title}
          </h1>
          <p
            className={cn(
              "mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg",
              align === "center" && "mx-auto",
            )}
          >
            {description}
          </p>
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </section>
  );
}
