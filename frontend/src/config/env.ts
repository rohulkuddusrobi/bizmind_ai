export type DataSource = "mock" | "api";

function resolveDataSource(value: string | undefined): DataSource {
  return value === "api" ? "api" : "mock";
}

function resolveLatency(value: string | undefined): number {
  if (!value) return 500;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 500;
}

/**
 * Public runtime configuration. Secrets never belong here — only `NEXT_PUBLIC_*`
 * values that are safe to expose to the browser.
 */
export const env = {
  /** Django REST base URL, e.g. "http://localhost:8000/api/v1". */
  apiBaseUrl: (process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api/v1").replace(/\/+$/, ""),
  /**
   * "mock" (default) serves the demo data layer. Set NEXT_PUBLIC_DATA_SOURCE=api
   * to route every service call through the Django REST API instead.
   */
  dataSource: resolveDataSource(process.env.NEXT_PUBLIC_DATA_SOURCE),
  /** Artificial latency (ms) applied by the mock layer so loading states are real. */
  mockLatencyMs: resolveLatency(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS),
} as const;
