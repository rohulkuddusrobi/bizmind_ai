import { apiListRequest, apiRequest } from "./http-client";
import type {
  Expense,
  ExpenseCategory,
  ExpenseCategoryPayload,
  ExpenseListParams,
  ExpensePayload,
  ExpenseService,
  ExpenseSummary,
} from "@/types";

function expensesPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/expenses${suffix}`;
}

function categoriesPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/expense-categories${suffix}`;
}

export const expenseApiService: ExpenseService = {
  list(businessId, params?: ExpenseListParams) {
    return apiListRequest<Expense>(expensesPath(businessId), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        date_from: params?.date_from,
        date_to: params?.date_to,
        category_id: params?.category_id,
        payment_method: params?.payment_method,
        search: params?.search,
        sort: params?.sort,
      },
    });
  },
  get(businessId, expenseId) {
    return apiRequest<Expense>(expensesPath(businessId, `/${encodeURIComponent(expenseId)}`));
  },
  create(businessId, payload: ExpensePayload) {
    return apiRequest<Expense>(expensesPath(businessId), { method: "POST", body: payload });
  },
  update(businessId, expenseId, payload) {
    return apiRequest<Expense>(expensesPath(businessId, `/${encodeURIComponent(expenseId)}`), {
      method: "PATCH",
      body: payload,
    });
  },
  remove(businessId, expenseId) {
    return apiRequest<void>(expensesPath(businessId, `/${encodeURIComponent(expenseId)}`), {
      method: "DELETE",
    });
  },
  summary(businessId, params) {
    return apiRequest<ExpenseSummary>(expensesPath(businessId, "/summary"), {
      query: { date_from: params?.date_from, date_to: params?.date_to },
    });
  },
  listCategories(businessId) {
    return apiRequest<ExpenseCategory[]>(categoriesPath(businessId));
  },
  createCategory(businessId, payload: ExpenseCategoryPayload) {
    return apiRequest<ExpenseCategory>(categoriesPath(businessId), {
      method: "POST",
      body: payload,
    });
  },
  updateCategory(businessId, categoryId, payload) {
    return apiRequest<ExpenseCategory>(
      categoriesPath(businessId, `/${encodeURIComponent(categoryId)}`),
      { method: "PATCH", body: payload },
    );
  },
  removeCategory(businessId, categoryId) {
    return apiRequest<void>(categoriesPath(businessId, `/${encodeURIComponent(categoryId)}`), {
      method: "DELETE",
    });
  },
};
