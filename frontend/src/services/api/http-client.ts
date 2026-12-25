import { env } from "@/config/env";
import { ApiError } from "@/lib/api-error";
import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  PagedResult,
  PaginationMeta,
} from "@/types";

export type QueryValue = string | number | boolean | null | undefined;

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  /** Serialized as JSON unless it is a FormData instance. */
  body?: unknown;
  /** Appended as URL query parameters; null/undefined/"" values are omitted. */
  query?: Record<string, QueryValue>;
}

/**
 * The auth token provider is injected by the session layer once real
 * authentication is wired. Kept outside components so UI never touches tokens.
 */
let authTokenProvider: () => string | null = () => null;

export function setAuthTokenProvider(provider: () => string | null): void {
  authTokenProvider = provider;
}

function buildUrl(path: string, query?: Record<string, QueryValue>): string {
  const base = env.apiBaseUrl.replace(/\/+$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = `${base}${normalizedPath}`;
  if (!query) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

function isSuccessEnvelope<T>(value: unknown): value is ApiSuccessResponse<T> {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    (value as { success?: unknown }).success === true &&
    "data" in value
  );
}

function isErrorEnvelope(value: unknown): value is ApiErrorResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "success" in value &&
    (value as { success?: unknown }).success === false &&
    "error" in value
  );
}

async function requestEnvelope<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiSuccessResponse<T>> {
  const { body, query, headers, ...init } = options;
  const finalHeaders = new Headers(headers);
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isFormData) {
    finalHeaders.set("Content-Type", "application/json");
  }
  finalHeaders.set("Accept", "application/json");

  const token = authTokenProvider();
  if (token) {
    finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...init,
      headers: finalHeaders,
      body: body === undefined ? undefined : isFormData ? (body as FormData) : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR",
      status: 0,
      message: "Unable to reach the BizMind server. Check your connection and try again.",
    });
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = undefined;
  }

  if (!response.ok || isErrorEnvelope(payload)) {
    if (isErrorEnvelope(payload)) {
      throw ApiError.fromResponse(payload.error, response.status);
    }
    throw new ApiError({
      code: `HTTP_${response.status}`,
      status: response.status,
      message: response.statusText || "The server could not complete the request.",
    });
  }

  if (!isSuccessEnvelope<T>(payload)) {
    throw new ApiError({
      code: "INVALID_RESPONSE",
      status: response.status,
      message: "The server returned an unexpected response shape.",
    });
  }

  return payload;
}

/** Performs a request and unwraps `data`. */
export async function apiRequest<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const envelope = await requestEnvelope<T>(path, options);
  return envelope.data;
}

/** Performs a list request and unwraps `data` + `meta.pagination`. */
export async function apiListRequest<T>(
  path: string,
  options?: ApiRequestOptions,
): Promise<PagedResult<T>> {
  const envelope = await requestEnvelope<T[]>(path, options);
  const items = Array.isArray(envelope.data) ? envelope.data : [];
  const pagination: PaginationMeta = envelope.meta?.pagination ?? {
    page: 1,
    page_size: items.length || 20,
    total_items: items.length,
    total_pages: 1,
  };
  return { items, pagination };
}

/** @internal exported for tests */
export const __httpInternals = { buildUrl };
