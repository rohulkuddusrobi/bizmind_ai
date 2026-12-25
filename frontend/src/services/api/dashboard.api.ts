import { apiRequest } from "./http-client";
import type { DashboardOverview, DashboardQuery, DashboardService } from "@/types";

export const dashboardApiService: DashboardService = {
  getOverview(businessId, query: DashboardQuery) {
    return apiRequest<DashboardOverview>(
      `/businesses/${encodeURIComponent(businessId)}/dashboard/overview`,
      { query: { preset: query.preset, from: query.from, to: query.to } },
    );
  },
};
