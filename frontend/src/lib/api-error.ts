import type { ApiErrorBody, ApiErrorItem } from "@/types";

/**
 * Normalized error thrown by the API and mock service layers. UI code can rely
 * on `code`, `status`, `details` and a user-safe `message` regardless of whether
 * data came from Django or the local mock layer.
 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details: ApiErrorItem[];

  constructor(params: {
    code: string;
    message: string;
    status?: number;
    details?: ApiErrorItem[];
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status ?? 500;
    this.details = params.details ?? [];
  }

  static fromResponse(body: ApiErrorBody, status: number): ApiError {
    return new ApiError({
      code: body.code,
      message: body.message,
      status,
      details: body.details,
    });
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Maps an ApiError to per-field messages for react-hook-form `setError`. */
export function toFieldErrors(error: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!isApiError(error)) return result;
  for (const detail of error.details) {
    if (detail.field && !result[detail.field]) {
      result[detail.field] = detail.message;
    }
  }
  return result;
}
