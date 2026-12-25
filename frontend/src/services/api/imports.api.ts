import { apiListRequest, apiRequest } from "./http-client";
import type {
  ImportColumnMapping,
  ImportCommitPayload,
  ImportEntityType,
  ImportHistoryParams,
  ImportJob,
  ImportPreview,
  ImportResult,
  ImportService,
  ImportValidationResult,
} from "@/types";

function importsPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/imports${suffix}`;
}

export const importApiService: ImportService = {
  upload(businessId, file: File, entityType: ImportEntityType) {
    const form = new FormData();
    form.append("file", file);
    form.append("entity_type", entityType);
    return apiRequest<ImportJob>(importsPath(businessId), { method: "POST", body: form });
  },
  preview(businessId, jobId) {
    return apiRequest<ImportPreview>(
      importsPath(businessId, `/${encodeURIComponent(jobId)}/preview`),
    );
  },
  validate(businessId, jobId, payload: { mapping: ImportColumnMapping }) {
    return apiRequest<ImportValidationResult>(
      importsPath(businessId, `/${encodeURIComponent(jobId)}/validate`),
      { method: "POST", body: payload },
    );
  },
  commit(businessId, jobId, payload: ImportCommitPayload) {
    return apiRequest<ImportResult>(
      importsPath(businessId, `/${encodeURIComponent(jobId)}/commit`),
      { method: "POST", body: payload },
    );
  },
  listJobs(businessId, params?: ImportHistoryParams) {
    return apiListRequest<ImportJob>(importsPath(businessId), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        entity_type: params?.entity_type,
        status: params?.status,
      },
    });
  },
  getJob(businessId, jobId) {
    return apiRequest<ImportJob>(importsPath(businessId, `/${encodeURIComponent(jobId)}`));
  },
};
