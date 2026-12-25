import { apiListRequest, apiRequest } from "./http-client";
import type {
  Category,
  CategoryPayload,
  CategoryService,
  Product,
  ProductListParams,
  ProductPayload,
  ProductService,
} from "@/types";

function productsPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/products${suffix}`;
}

function categoriesPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/categories${suffix}`;
}

export const productApiService: ProductService = {
  list(businessId, params?: ProductListParams) {
    return apiListRequest<Product>(productsPath(businessId), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        search: params?.search,
        category_id: params?.category_id,
        stock_status: params?.stock_status,
        sort: params?.sort,
      },
    });
  },
  get(businessId, productId) {
    return apiRequest<Product>(productsPath(businessId, `/${encodeURIComponent(productId)}`));
  },
  create(businessId, payload: ProductPayload) {
    return apiRequest<Product>(productsPath(businessId), { method: "POST", body: payload });
  },
  update(businessId, productId, payload) {
    return apiRequest<Product>(productsPath(businessId, `/${encodeURIComponent(productId)}`), {
      method: "PATCH",
      body: payload,
    });
  },
  remove(businessId, productId) {
    return apiRequest<void>(productsPath(businessId, `/${encodeURIComponent(productId)}`), {
      method: "DELETE",
    });
  },
};

export const categoryApiService: CategoryService = {
  list(businessId) {
    return apiRequest<Category[]>(categoriesPath(businessId));
  },
  create(businessId, payload: CategoryPayload) {
    return apiRequest<Category>(categoriesPath(businessId), { method: "POST", body: payload });
  },
  update(businessId, categoryId, payload) {
    return apiRequest<Category>(categoriesPath(businessId, `/${encodeURIComponent(categoryId)}`), {
      method: "PATCH",
      body: payload,
    });
  },
  remove(businessId, categoryId) {
    return apiRequest<void>(categoriesPath(businessId, `/${encodeURIComponent(categoryId)}`), {
      method: "DELETE",
    });
  },
};
