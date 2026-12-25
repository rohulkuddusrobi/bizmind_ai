import { apiRequest } from "./http-client";
import type {
  AnalyticsService,
  ExportRequestParams,
  ExportResult,
  ReportDocument,
  ReportParams,
  ReportType,
} from "@/types";

function reportsPath(businessId: string, suffix: string): string {
  return `/businesses/${encodeURIComponent(businessId)}/reports${suffix}`;
}

function reportQuery(params?: ReportParams) {
  return {
    date_from: params?.date_from,
    date_to: params?.date_to,
    group_by: params?.group_by,
    preset: params?.preset,
  };
}

export const analyticsApiService: AnalyticsService = {
  getSalesReport(businessId, params) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/sales"), {
      query: reportQuery(params),
    });
  },
  getProfitLossReport(businessId, params) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/profit-loss"), {
      query: reportQuery(params),
    });
  },
  getExpenseReport(businessId, params) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/expenses"), {
      query: reportQuery(params),
    });
  },
  getProductPerformance(businessId, params) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/product-performance"), {
      query: reportQuery(params),
    });
  },
  getInventoryReport(businessId) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/inventory"));
  },
  getMonthlyComparison(businessId, params) {
    return apiRequest<ReportDocument>(reportsPath(businessId, "/monthly-comparison"), {
      query: { months: params?.months },
    });
  },
  exportReport(businessId, reportType: ReportType, params: ExportRequestParams) {
    return apiRequest<ExportResult>(
      reportsPath(businessId, `/${encodeURIComponent(reportType)}/export`),
      { query: { format: params.format, ...reportQuery(params) } },
    );
  },
};
