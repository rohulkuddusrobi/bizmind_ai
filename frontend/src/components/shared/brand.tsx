import Link from "next/link";

import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  inverted?: boolean;
  compact?: boolean;
  className?: string;
}

/** BizMind AI mark — an ascending three-bar chart inside a rounded tile. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-primary text-white shadow-[0_2px_8px_-1px_rgb(37_99_235_/_0.45)]",
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-5">
        <rect x="4.5" y="13" width="3.4" height="6.5" rx="1.7" fill="currentColor" opacity="0.55" />
        <rect x="10.3" y="9" width="3.4" height="10.5" rx="1.7" fill="currentColor" opacity="0.8" />
        <rect x="16.1" y="4.5" width="3.4" height="15" rx="1.7" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Brand({ href = "/", inverted = false, compact = false, className }: BrandProps) {
  return (
    <Link
      href={href}
      aria-label="BizMind AI — home"
      className={cn(
        "group inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        className,
      )}
    >
      <BrandMark />
      {!compact && (
        <span
          className={cn(
            "font-heading text-[1.0625rem] font-bold tracking-[-0.025em] whitespace-nowrap",
            inverted ? "text-white" : "text-slate-900",
          )}
        >
          BizMind
          <span className={inverted ? "text-sky-300" : "text-primary"}> AI</span>
        </span>
      )}
    </Link>
  );
}
