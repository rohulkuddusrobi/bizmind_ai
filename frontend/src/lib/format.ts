const CURRENCY_SYMBOLS: Record<string, string> = {
  BDT: "৳",
  USD: "$",
  EUR: "€",
  INR: "₹",
  PKR: "₨",
  LKR: "Rs",
  NPR: "रू",
};

const SUB_CONTINENT_CURRENCIES = new Set(["BDT", "INR", "PKR", "LKR", "NPR"]);

export function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function trimZeros(value: number, digits: number): string {
  return Number(value.toFixed(digits)).toString();
}

export function formatNumber(
  value: string | number | null | undefined,
  options: { compact?: boolean; decimals?: number; useGrouping?: boolean } = {},
): string {
  const num = toNumber(value);
  if (options.compact) return compactNumber(num, options.decimals ?? 1);
  const decimals = options.decimals ?? 0;
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
    useGrouping: options.useGrouping ?? true,
  }).format(num);
}

function compactNumber(num: number, digits: number): string {
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  if (abs >= 1_000_000_000) return `${sign}${trimZeros(abs / 1_000_000_000, digits)}B`;
  if (abs >= 1_000_000) return `${sign}${trimZeros(abs / 1_000_000, digits)}M`;
  if (abs >= 1_000) return `${sign}${trimZeros(abs / 1_000, digits)}K`;
  return `${sign}${trimZeros(abs, digits)}`;
}

export function formatCurrency(
  value: string | number | null | undefined,
  options: {
    currency?: string;
    compact?: boolean;
    decimals?: number;
    showSymbol?: boolean;
  } = {},
): string {
  const currency = (options.currency ?? "BDT").toUpperCase();
  const num = toNumber(value);
  const symbol = options.showSymbol === false ? "" : (CURRENCY_SYMBOLS[currency] ?? `${currency} `);
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  let body: string;

  if (options.compact) {
    if (SUB_CONTINENT_CURRENCIES.has(currency)) {
      if (abs >= 10_000_000) body = `${trimZeros(abs / 10_000_000, 2)}Cr`;
      else if (abs >= 100_000) body = `${trimZeros(abs / 100_000, 2)}L`;
      else if (abs >= 1_000) body = `${trimZeros(abs / 1_000, 1)}K`;
      else body = trimZeros(abs, 0);
    } else {
      body = compactNumber(abs, 1);
    }
  } else {
    const decimals = options.decimals ?? 0;
    body = new Intl.NumberFormat(SUB_CONTINENT_CURRENCIES.has(currency) ? "en-IN" : "en-US", {
      maximumFractionDigits: decimals,
      minimumFractionDigits: decimals,
    }).format(abs);
  }

  return `${sign}${symbol}${body}`;
}

export function formatPercent(
  value: number | string | null | undefined,
  options: { decimals?: number; signed?: boolean } = {},
): string {
  const num = toNumber(value);
  const decimals = options.decimals ?? 1;
  const sign = options.signed && num > 0 ? "+" : "";
  return `${sign}${num.toFixed(decimals)}%`;
}

function parseDate(value: string | Date): Date {
  if (value instanceof Date) return value;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T00:00:00`);
  }
  return new Date(value);
}

export function formatDate(
  value: string | Date,
  style: "short" | "medium" | "long" | "monthShort" | "monthYear" | "weekday" = "medium",
): string {
  const date = parseDate(value);
  if (Number.isNaN(date.getTime())) return "—";

  switch (style) {
    case "short":
      return new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
      }).format(date);
    case "long":
      return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
    case "monthShort":
      return new Intl.DateTimeFormat("en-GB", { month: "short" }).format(date);
    case "monthYear":
      return new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric" }).format(date);
    case "weekday":
      return new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(date);
    case "medium":
    default:
      return new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date);
  }
}

export function formatRelativeTime(value: string | Date, now: Date = new Date()): string {
  const date = parseDate(value);
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (Number.isNaN(seconds)) return "—";
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(date, "medium");
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  card: "Card",
  mobile_banking: "Mobile banking",
  bank_transfer: "Bank transfer",
  other: "Other",
};

export const SALE_STATUS_LABELS: Record<string, string> = {
  completed: "Completed",
  pending: "Pending",
  refunded: "Refunded",
  cancelled: "Cancelled",
};
