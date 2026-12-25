import { apiListRequest, apiRequest } from "./http-client";
import type {
  InventoryService,
  InventorySummary,
  StockLevelListParams,
  StockLevelRow,
  StockMovement,
  StockMovementCreatePayload,
  StockMovementListParams,
} from "@/types";

function inventoryPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/inventory${suffix}`;
}

export const inventoryApiService: InventoryService = {
  summary(businessId) {
    return apiRequest<InventorySummary>(inventoryPath(businessId, "/summary"));
  },
  listStock(businessId, params?: StockLevelListParams) {
    return apiListRequest<StockLevelRow>(inventoryPath(businessId, "/stock"), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        search: params?.search,
        status: params?.status,
        category_id: params?.category_id,
        sort: params?.sort,
      },
    });
  },
  listMovements(businessId, params?: StockMovementListParams) {
    return apiListRequest<StockMovement>(inventoryPath(businessId, "/movements"), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        product_id: params?.product_id,
        movement_type: params?.movement_type,
        date_from: params?.date_from,
        date_to: params?.date_to,
        sort: params?.sort,
      },
    });
  },
  recordMovement(businessId, payload: StockMovementCreatePayload) {
    return apiRequest<StockMovement>(inventoryPath(businessId, "/movements"), {
      method: "POST",
      body: payload,
    });
  },
};
