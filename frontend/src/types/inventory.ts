import type { ISODateTime, DecimalString, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";
import type { StockStatus } from "./catalog";

export type StockMovementType = "in" | "out" | "adjustment" | "sale" | "return" | "opening";

export type StockReferenceType = "sale" | "manual" | "import" | "return" | null;

export interface StockMovementProduct {
  id: UUID;
  name: string;
  sku: string;
}

export interface StockMovement {
  id: UUID;
  business_id: UUID;
  product_id: UUID;
  movement_type: StockMovementType;
  /** Positive for in/out/sale/return/opening; a signed non-zero delta for adjustment. */
  quantity: number;
  unit_cost: DecimalString | null;
  reference_type: StockReferenceType;
  reference_id: UUID | null;
  note: string | null;
  occurred_at: ISODateTime;
  created_by: UUID | null;
  created_at: ISODateTime;
  product?: StockMovementProduct;
}

/** Manual movements accepted from the inventory UI. */
export interface StockMovementCreatePayload {
  product_id: UUID;
  movement_type: Extract<StockMovementType, "in" | "out" | "adjustment">;
  quantity: number;
  unit_cost?: DecimalString | null;
  note?: string | null;
  occurred_at?: ISODateTime;
}

export interface StockMovementListParams extends PaginationParams {
  product_id?: UUID;
  movement_type?: StockMovementType;
  date_from?: string;
  date_to?: string;
  sort?: "-occurred_at" | "occurred_at";
}

export interface LowStockAlert {
  product_id: UUID;
  name: string;
  sku: string;
  current_stock: number;
  low_stock_threshold: number;
  status: Extract<StockStatus, "low_stock" | "out_of_stock">;
}

export interface InventorySummary {
  total_products: number;
  in_stock: number;
  low_stock: number;
  out_of_stock: number;
  /** current_stock × purchase_price summed across all products. */
  stock_value: DecimalString;
  low_stock_products: LowStockAlert[];
}

export interface StockLevelRow {
  product_id: UUID;
  name: string;
  sku: string;
  category_name: string | null;
  current_stock: number;
  low_stock_threshold: number;
  status: StockStatus;
  stock_value: DecimalString;
}

export interface StockLevelListParams extends PaginationParams {
  search?: string;
  status?: StockStatus;
  category_id?: UUID;
  sort?: "name" | "-name" | "current_stock" | "-current_stock" | "-stock_value";
}

export interface InventoryService {
  summary(businessId: UUID): Promise<InventorySummary>;
  listStock(businessId: UUID, params?: StockLevelListParams): Promise<PagedResult<StockLevelRow>>;
  listMovements(businessId: UUID, params?: StockMovementListParams): Promise<PagedResult<StockMovement>>;
  recordMovement(businessId: UUID, payload: StockMovementCreatePayload): Promise<StockMovement>;
}
