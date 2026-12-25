import { BUSINESS_TYPE_LABELS } from "@/config/site";
import { cn } from "@/lib/utils";
import type { BusinessSummary } from "@/types";

interface BusinessAvatarProps {
  business: Pick<BusinessSummary, "name" | "business_type">;
  className?: string;
}

/** Small rounded monogram used for a business in the switcher and sidebar. */
export function BusinessAvatar({ business, className }: BusinessAvatarProps) {
  const initials = business.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-sky-500 font-heading text-xs font-bold text-white shadow-[0_2px_6px_-1px_rgb(37_99_235_/_0.4)]",
        className,
      )}
    >
      {initials || "B"}
    </span>
  );
}

export function businessTypeLabel(type: BusinessSummary["business_type"]): string {
  return BUSINESS_TYPE_LABELS[type] ?? type;
}
