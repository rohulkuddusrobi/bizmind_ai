import type { ISODate, ISODateTime, DecimalString, PaymentMethod, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";

export type SaleStatus = "completed" | "pending" | "refunded" | "cancelled";

/** A single line in a sale. Product name, SKU, price and cost are snapshots. */
export interface SaleItem {
  id: UUID;
  sale_id: UUID;
  product_id: UUID;
  product_name: string;
  sku: string;
  quantity: number;
  unit_price: DecimalString;
  /** Purchase cost at the time of sale — used for COGS / profit calculations. */
  unit_cost: DecimalString;
  line_total: DecimalString;
}

export interface Sale {
  id: UUID;
  business_id: UUID;
  invoice_number: string;
  sale_date: ISODate;
  customer_name: string | null;
  /** Sum of line totals before sale-level discount. */
  total_amount: DecimalString;
  discount: DecimalString;
  /** total_amount - discount. */
  net_amount: DecimalString;
  payment_method: PaymentMethod;
  status: SaleStatus;
  notes: string | null;
  created_by: UUID | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  sale_items: SaleItem[];
}

/** Lightweight sale row used by lists and recent-transactions widgets. */
export interface SaleSummary {
  id: UUID;
  invoice_number: string;
  sale_date: ISODate;
  customer_name: string | null;
  total_amount: DecimalString;
  discount: DecimalString;
  net_amount: DecimalString;
  payment_method: PaymentMethod;
  status: SaleStatus;
  items_count: number;
  created_at?: ISODateTime;
}

export interface SaleItemCreatePayload {
  product_id: UUID;
  quantity: number;
  /** Optional price override. Defaults to the product's selling_price on the server. */
  unit_price?: DecimalString;
}

export interface SaleCreatePayload {
  sale_date?: ISODate;
  customer_name?: string | null;
  items: SaleItemCreatePayload[];
  discount?: DecimalString;
  payment_method: PaymentMethod;
  status?: Extract<SaleStatus, "completed" | "pending">;
  notes?: string | null;
}

export interface SaleListParams extends PaginationParams {
  date_from?: ISODate;
  date_to?: ISODate;
  status?: SaleStatus;
  payment_method?: PaymentMethod;
  search?: string;
  sort?: "-sale_date" | "sale_date" | "-net_amount" | "net_amount";
}

export interface SaleService {
  list(businessId: UUID, params?: SaleListParams): Promise<PagedResult<SaleSummary>>;
  get(businessId: UUID, saleId: UUID): Promise<Sale>;
  create(businessId: UUID, payload: SaleCreatePayload): Promise<Sale>;
  refund(businessId: UUID, saleId: UUID): Promise<Sale>;
  /** Returns the URL of a generated PDF invoice (or streams it in the real API). */
  getInvoice(businessId: UUID, saleId: UUID): Promise<{ invoice_url: string; invoice_number: string }>;
}
