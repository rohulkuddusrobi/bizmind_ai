import { env } from "@/config/env";
import type {
  AnalyticsService,
  AssistantService,
  AuthService,
  BusinessService,
  CategoryService,
  DashboardService,
  ExpenseService,
  ImportService,
  InventoryService,
  NotificationService,
  ProductService,
  SaleService,
} from "@/types";

import { analyticsApiService } from "./api/analytics.api";
import { assistantApiService } from "./api/assistant.api";
import { authApiService } from "./api/auth.api";
import { businessApiService } from "./api/business.api";
import { dashboardApiService } from "./api/dashboard.api";
import { expenseApiService } from "./api/expenses.api";
import { importApiService } from "./api/imports.api";
import { inventoryApiService } from "./api/inventory.api";
import { notificationApiService } from "./api/notifications.api";
import { categoryApiService, productApiService } from "./api/products.api";
import { saleApiService } from "./api/sales.api";
import { authMockService } from "./mock/auth.mock";
import { businessMockService } from "./mock/business.mock";
import { dashboardMockService } from "./mock/dashboard.mock";
import { notificationMockService } from "./mock/notifications.mock";
import { createUnavailableMock } from "./mock/stubs";

/**
 * Single service facade consumed by features. With NEXT_PUBLIC_DATA_SOURCE=mock
 * (default) the preview layer serves data; switch to "api" to route every call
 * through the Django REST endpoints without touching a single component.
 */
const useApi = env.dataSource === "api";

function pick<T>(api: T, mock: T): T {
  return useApi ? api : mock;
}

export const authService: AuthService = pick(authApiService, authMockService);
export const businessService: BusinessService = pick(businessApiService, businessMockService);
export const dashboardService: DashboardService = pick(
  dashboardApiService,
  dashboardMockService,
);
export const notificationService: NotificationService = pick(
  notificationApiService,
  notificationMockService,
);

/* Modules whose mock services arrive with their own milestones. Until then the
 * preview layer rejects with DEMO_NOT_AVAILABLE instead of faking records. */
export const productService: ProductService = pick(
  productApiService,
  createUnavailableMock<ProductService>("Products"),
);
export const categoryService: CategoryService = pick(
  categoryApiService,
  createUnavailableMock<CategoryService>("Categories"),
);
export const saleService: SaleService = pick(
  saleApiService,
  createUnavailableMock<SaleService>("Sales"),
);
export const expenseService: ExpenseService = pick(
  expenseApiService,
  createUnavailableMock<ExpenseService>("Expenses"),
);
export const inventoryService: InventoryService = pick(
  inventoryApiService,
  createUnavailableMock<InventoryService>("Inventory"),
);
export const importService: ImportService = pick(
  importApiService,
  createUnavailableMock<ImportService>("Data import"),
);
export const analyticsService: AnalyticsService = pick(
  analyticsApiService,
  createUnavailableMock<AnalyticsService>("Analytics & reports"),
);
export const assistantService: AssistantService = pick(
  assistantApiService,
  createUnavailableMock<AssistantService>("AI Business Assistant"),
);

export { ApiError, getErrorMessage, isApiError, toFieldErrors } from "@/lib/api-error";
export { setAuthTokenProvider } from "./api/http-client";
