import { env } from "@/config/env";
import type { PagedResult } from "@/types";

/** Resolves after the configured mock latency so loading states behave realistically. */
export function mockDelay(ms: number = env.mockLatencyMs): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function paginate<T>(items: T[], page = 1, pageSize = 20): PagedResult<T> {
  const safePageSize = Math.min(Math.max(pageSize, 1), 100);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * safePageSize;
  return {
    items: items.slice(start, start + safePageSize),
    pagination: {
      page: safePage,
      page_size: safePageSize,
      total_items: totalItems,
      total_pages: totalPages,
    },
  };
}

export function roundMoney(value: number): string {
  return (Math.round((value + Number.EPSILON) * 100) / 100).toFixed(2);
}

export function roundTo(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
