import type { ISODate, ISODateTime, DecimalString, PaymentMethod, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";

export interface ExpenseCategorySummary {
  id: UUID;
  name: string;
}

export interface ExpenseCategory {
  id: UUID;
  business_id: UUID;
  name: string;
  description: string | null;
  /** Read-only aggregate returned by the API. */
  expense_count?: number;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

export interface ExpenseCategoryPayload {
  name: string;
  description?: string | null;
}

export interface Expense {
  id: UUID;
  business_id: UUID;
  category_id: UUID;
  description: string;
  amount: DecimalString;
  expense_date: ISODate;
  payment_method: PaymentMethod;
  reference: string | null;
  created_at: ISODateTime;
  updated_at: ISODateTime;
  category?: ExpenseCategorySummary | null;
}

export interface ExpensePayload {
  category_id: UUID;
  description: string;
  amount: DecimalString;
  expense_date: ISODate;
  payment_method: PaymentMethod;
  reference?: string | null;
}

export interface ExpenseListParams extends PaginationParams {
  date_from?: ISODate;
  date_to?: ISODate;
  category_id?: UUID;
  payment_method?: PaymentMethod;
  search?: string;
  sort?: "-expense_date" | "expense_date" | "-amount" | "amount";
}

export interface ExpenseBreakdownItem {
  category_id: UUID;
  name: string;
  amount: DecimalString;
  share_percent: number;
}

export interface ExpenseSummary {
  range: { from: ISODate; to: ISODate };
  total_amount: DecimalString;
  transaction_count: number;
  by_category: ExpenseBreakdownItem[];
  monthly: { month: string; amount: DecimalString }[];
}

export interface ExpenseService {
  list(businessId: UUID, params?: ExpenseListParams): Promise<PagedResult<Expense>>;
  get(businessId: UUID, expenseId: UUID): Promise<Expense>;
  create(businessId: UUID, payload: ExpensePayload): Promise<Expense>;
  update(businessId: UUID, expenseId: UUID, payload: Partial<ExpensePayload>): Promise<Expense>;
  remove(businessId: UUID, expenseId: UUID): Promise<void>;
  summary(
    businessId: UUID,
    params?: { date_from?: ISODate; date_to?: ISODate },
  ): Promise<ExpenseSummary>;
  listCategories(businessId: UUID): Promise<ExpenseCategory[]>;
  createCategory(businessId: UUID, payload: ExpenseCategoryPayload): Promise<ExpenseCategory>;
  updateCategory(
    businessId: UUID,
    categoryId: UUID,
    payload: Partial<ExpenseCategoryPayload>,
  ): Promise<ExpenseCategory>;
  removeCategory(businessId: UUID, categoryId: UUID): Promise<void>;
}
