import type { ISODateTime, DecimalString, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export interface CategorySummary {
  id: UUID;
  name: string;
}

export interface Category {
  id: UUID;
  business_id: UUID;
  name: string;
  description: string | null;
  /** Read-only aggregate returned by the API. */
  product_count?: number;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface CategoryPayload {
  name: string;
  description?: string | null;
}

export interface Product {
  id: UUID;
  business_id: UUID;
  name: string;
  sku: string;
  category_id: UUID | null;
  purchase_price: DecimalString;
  selling_price: DecimalString;
  current_stock: number;
  low_stock_threshold: number;
  description: string | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  /** Read-only expansion when the API is called with include=category. */
  category?: CategorySummary | null;
}

export interface ProductPayload {
  name: string;
  sku: string;
  category_id: UUID | null;
  purchase_price: DecimalString;
  selling_price: DecimalString;
  current_stock: number;
  low_stock_threshold: number;
  description?: string | null;
}

export interface ProductListParams extends PaginationParams {
  search?: string;
  category_id?: UUID;
  stock_status?: StockStatus;
  /** Allowed values: name, -name, selling_price, -selling_price, current_stock, -current_stock, created_at, -created_at */
  sort?: string;
}

export interface ProductService {
  list(businessId: UUID, params?: ProductListParams): Promise<PagedResult<Product>>;
  get(businessId: UUID, productId: UUID): Promise<Product>;
  create(businessId: UUID, payload: ProductPayload): Promise<Product>;
  update(businessId: UUID, productId: UUID, payload: Partial<ProductPayload>): Promise<Product>;
  remove(businessId: UUID, productId: UUID): Promise<void>;
}

export interface CategoryService {
  list(businessId: UUID): Promise<Category[]>;
  create(businessId: UUID, payload: CategoryPayload): Promise<Category>;
  update(businessId: UUID, categoryId: UUID, payload: Partial<CategoryPayload>): Promise<Category>;
  remove(businessId: UUID, categoryId: UUID): Promise<void>;
}
