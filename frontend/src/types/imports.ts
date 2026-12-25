import type { ISODateTime, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";

export type ImportEntityType = "products" | "sales" | "expenses";

export type ImportFileType = "csv" | "xlsx" | "xls";

export type ImportJobStatus =
  | "uploaded"
  | "mapping_required"
  | "validated"
  | "completed"
  | "failed";

export type ImportRowStatus = "valid" | "warning" | "error" | "duplicate" | "imported" | "skipped";

/** Maps a system field (e.g. "selling_price") to an uploaded column header. */
export type ImportColumnMapping = Record<string, string | null>;

export type ImportDuplicateStrategy = "skip" | "update" | "fail";

export interface ImportJob {
  id: UUID;
  business_id: UUID;
  entity_type: ImportEntityType;
  file_name: string;
  file_type: ImportFileType;
  file_size_bytes: number;
  status: ImportJobStatus;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  duplicate_rows: number;
  imported_rows: number;
  created_at: ISODateTime;
  completed_at: ISODateTime | null;
}

export interface ImportPreview {
  job_id: UUID;
  entity_type: ImportEntityType;
  columns: string[];
  sample_rows: Record<string, string | number | null>[];
  total_rows: number;
}

export interface ImportRowIssue {
  row_number: number;
  field: string;
  code: string;
  message: string;
  value?: string | null;
}

export interface ImportDuplicate {
  row_number: number;
  /** The duplicate key, e.g. SKU for products. */
  key: string;
  field: string;
  existing_record_id: UUID | null;
  reason: string;
}

export interface ImportPreviewRow {
  row_number: number;
  data: Record<string, string | number | null>;
  status: ImportRowStatus;
  errors: ImportRowIssue[];
}

export interface ImportValidationResult {
  job_id: UUID;
  status: Extract<ImportJobStatus, "validated" | "failed">;
  summary: {
    total_rows: number;
    valid_rows: number;
    error_rows: number;
    duplicate_rows: number;
  };
  issues: ImportRowIssue[];
  duplicates: ImportDuplicate[];
  rows: ImportPreviewRow[];
}

export interface ImportCommitPayload {
  mapping: ImportColumnMapping;
  duplicate_strategy: ImportDuplicateStrategy;
}

export interface ImportResult {
  job_id: UUID;
  status: Extract<ImportJobStatus, "completed" | "failed">;
  imported_rows: number;
  skipped_rows: number;
  failed_rows: number;
  completed_at: ISODateTime;
  errors?: ImportRowIssue[];
}

export interface ImportHistoryParams extends PaginationParams {
  entity_type?: ImportEntityType;
  status?: ImportJobStatus;
}

export interface ImportService {
  /** Step 1 — upload a CSV/XLSX file and create an import job. */
  upload(businessId: UUID, file: File, entityType: ImportEntityType): Promise<ImportJob>;
  /** Step 2 — inspect the uploaded sheet. */
  preview(businessId: UUID, jobId: UUID): Promise<ImportPreview>;
  /** Steps 3–5 — send mapping and receive validation errors and duplicates. */
  validate(
    businessId: UUID,
    jobId: UUID,
    payload: { mapping: ImportColumnMapping },
  ): Promise<ImportValidationResult>;
  /** Steps 6–7 — confirm import and receive a summary. */
  commit(businessId: UUID, jobId: UUID, payload: ImportCommitPayload): Promise<ImportResult>;
  /** Step 8 — import history. */
  listJobs(businessId: UUID, params?: ImportHistoryParams): Promise<PagedResult<ImportJob>>;
  getJob(businessId: UUID, jobId: UUID): Promise<ImportJob>;
}
