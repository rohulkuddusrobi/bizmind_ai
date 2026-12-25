export interface PaginationParams {
  /** 1-based page number. Defaults to 1. */
  page?: number;
  /** Defaults to 20. Maximum 100. */
  page_size?: number;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

/** Stable result shape returned by every paginated service method. */
export interface PagedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

/** Raw success envelope returned by the Django REST API. */
export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    pagination?: PaginationMeta;
    request_id?: string;
    [key: string]: unknown;
  };
}

export interface ApiErrorItem {
  /** Optional form field name, e.g. "sku". */
  field?: string;
  code?: string;
  message: string;
}

export interface ApiErrorBody {
  /** Machine-readable error code, e.g. "VALIDATION_ERROR", "NOT_FOUND". */
  code: string;
  message: string;
  details?: ApiErrorItem[];
}

/** Raw error envelope returned by the Django REST API. */
export interface ApiErrorResponse {
  success: false;
  error: ApiErrorBody;
  meta?: { request_id?: string };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

/** Shared query parameters supported by list endpoints that allow date filters. */
export interface DateRangeParams {
  /** Inclusive start date (YYYY-MM-DD). */
  date_from?: string;
  /** Inclusive end date (YYYY-MM-DD). */
  date_to?: string;
}
