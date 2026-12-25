import { apiListRequest, apiRequest } from "./http-client";
import type {
  Sale,
  SaleCreatePayload,
  SaleListParams,
  SaleService,
  SaleSummary,
} from "@/types";

function salesPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/sales${suffix}`;
}

export const saleApiService: SaleService = {
  list(businessId, params?: SaleListParams) {
    return apiListRequest<SaleSummary>(salesPath(businessId), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        date_from: params?.date_from,
        date_to: params?.date_to,
        status: params?.status,
        payment_method: params?.payment_method,
        search: params?.search,
        sort: params?.sort,
      },
    });
  },
  get(businessId, saleId) {
    return apiRequest<Sale>(salesPath(businessId, `/${encodeURIComponent(saleId)}`));
  },
  create(businessId, payload: SaleCreatePayload) {
    return apiRequest<Sale>(salesPath(businessId), { method: "POST", body: payload });
  },
  refund(businessId, saleId) {
    return apiRequest<Sale>(salesPath(businessId, `/${encodeURIComponent(saleId)}/refund`), {
      method: "POST",
    });
  },
  getInvoice(businessId, saleId) {
    return apiRequest<{ invoice_url: string; invoice_number: string }>(
      salesPath(businessId, `/${encodeURIComponent(saleId)}/invoice`),
    );
  },
};
