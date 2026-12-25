# BizMind AI — Data Models

| | |
| --- | --- |
| **Document status** | Mirrors the TypeScript definitions in `frontend/src/types/*.ts` (the implementation source of truth) |
| **Last updated** | 2026-12-26 |
| **Companion documents** | [`API_CONTRACT.md`](./API_CONTRACT.md) (transport) · [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) (Oracle columns) |

This document describes every shared type exchanged between the frontend and the future backend. If
this document and `frontend/src/types` ever disagree, the TypeScript definitions are correct and this
document must be updated.

---

## 1. Serialization rules

| Concept | TypeScript alias | JSON representation | Example |
| --- | --- | --- | --- |
| Identifier | `UUID = string` | Lower-case UUID string | `"b0000000-0000-4000-8000-000000000001"` |
| Calendar date | `ISODate = string` | `YYYY-MM-DD`, no timezone | `"2026-12-26"` |
| Timestamp | `ISODateTime = string` | ISO-8601 UTC with `Z` | `"2026-12-26T09:15:00Z"` |
| Money / decimals | `DecimalString = string` | Fixed 2-decimal string — never a JSON number | `"1250.50"` |
| Booleans | `boolean` | `true` / `false` | `true` |
| Optional values | `T \| null` or `field?: T` | `null` is an explicit empty value; omitted means "not requested / not changed" | — |
| Enumerations | String literal unions | Exact lower-case strings from §2 | `"mobile_banking"` |

Rules of thumb:

- Consumers convert decimals with `toNumber()` (`src/lib/format.ts`) only for display or charting.
- Dates without time (`sale_date`, `expense_date`) are business-local calendar dates and must never be
  shifted by timezone conversion in the browser.
- Percent values are JSON numbers (e.g. `share_percent: 26.6`), not strings.
- Quantity/count values are JSON integers.

---

## 2. Enumerations

| Enum | Values | Notes |
| --- | --- | --- |
| `CurrencyCode` | `BDT`, `USD`, `EUR`, `INR`, `PKR`, `LKR`, `NPR` | Display via `formatCurrency()`; BDT is the default |
| `BusinessType` | `clothing`, `grocery`, `electronics`, `general_retail`, `other` | Labels via `BUSINESS_TYPE_LABELS` in the app |
| `PaymentMethod` | `cash`, `card`, `mobile_banking`, `bank_transfer`, `other` | Display labels in `PAYMENT_METHOD_LABELS` |
| `BusinessRole` | `owner`, `manager`, `staff`, `viewer` | Labels in `ROLE_LABELS`, descriptions in `ROLE_DESCRIPTIONS` |
| `TrendDirection` | `up`, `down`, `flat` | KPI trend indicator |
| `Permission` | `dashboard:view`, `products:view`, `products:manage`, `categories:manage`, `sales:view`, `sales:manage`, `expenses:view`, `expenses:manage`, `inventory:view`, `inventory:manage`, `imports:manage`, `analytics:view`, `assistant:use`, `notifications:view`, `settings:view`, `settings:manage`, `members:manage` | UI capability identifiers; the matrix per role lives in `src/config/permissions.ts` |
| `MembershipStatus` | `active`, `invited`, `suspended` | Only `active` grants access |
| `StockStatus` | `in_stock`, `low_stock`, `out_of_stock` | Derived from stock vs threshold (never stored) |
| `SaleStatus` | `completed`, `pending`, `refunded`, `cancelled` | Only `completed` counts as revenue and moves stock |
| `StockMovementType` | `in`, `out`, `adjustment`, `sale`, `return`, `opening` | `sale`, `return`, `opening` are system-created |
| `StockReferenceType` | `sale`, `manual`, `import`, `return` (or `null`) | Paired with `reference_id` |
| `ImportEntityType` | `products`, `sales`, `expenses` | Import targets |
| `ImportFileType` | `csv`, `xlsx`, `xls` | Accepted upload types |
| `ImportJobStatus` | `uploaded`, `mapping_required`, `validated`, `completed`, `failed` | Job lifecycle |
| `ImportRowStatus` | `valid`, `warning`, `error`, `duplicate`, `imported`, `skipped` | Per-row state in previews/results |
| `ImportDuplicateStrategy` | `skip`, `update`, `fail` | How commit treats duplicate keys |
| `DashboardPreset` | `today`, `7d`, `month`, `custom` | Dashboard range selector |
| `SalesTrendGranularity` | `daily`, `weekly`, `monthly` | Toggle on the sales trend chart |
| `InsightCategory` | `inventory`, `sales`, `profit`, `expense`, `general` | Icon/tone of an insight card |
| `ReportType` | `sales`, `profit_loss`, `expenses`, `product_performance`, `inventory`, `monthly_comparison` | Report endpoints and export paths |
| `ReportFormat` | `pdf`, `xlsx` | Export formats |
| `ReportColumnType` | `string`, `number`, `currency`, `date`, `percent` | Table cell renderer hint |
| `AssistantLanguage` | `en`, `bn` | Reply language (English / Bangla) |
| `AssistantMessageRole` | `user`, `assistant`, `system` | Message author |
| `AssistantMessageStatus` | `complete`, `pending`, `failed` | Generation state |
| `NotificationType` | `low_stock`, `out_of_stock`, `import_completed`, `report_ready`, `assistant`, `system` | Notification category |

---

## 3. API envelope types (`src/types/api.ts`)

| Type | Fields | Notes |
| --- | --- | --- |
| `PaginationParams` | `page?: number`, `page_size?: number` | `page` 1-based default 1; `page_size` default 20 max 100 |
| `PaginationMeta` | `page`, `page_size`, `total_items`, `total_pages` | Present in `meta.pagination` on list responses |
| `PagedResult<T>` | `items: T[]`, `pagination: PaginationMeta` | What every paginated service method returns (unwrapped) |
| `ApiSuccessResponse<T>` | `success: true`, `data: T`, `meta?: { pagination?, request_id?, [key]: unknown }` | Raw envelope |
| `ApiErrorItem` | `field?: string`, `code?: string`, `message: string` | Field-level error detail |
| `ApiErrorBody` | `code: string`, `message: string`, `details?: ApiErrorItem[]` | Error payload |
| `ApiErrorResponse` | `success: false`, `error: ApiErrorBody`, `meta?: { request_id? }` | Raw error envelope |
| `ApiResponse<T>` | `ApiSuccessResponse<T> \| ApiErrorResponse` | Union of both envelopes |

Client-side error object (`src/lib/api-error.ts`, not a wire type): `ApiError` with `code`, `status`,
`message`, `details: ApiErrorItem[]`. Helpers: `isApiError`, `getErrorMessage(error, fallback?)`,
`toFieldErrors(error) → Record<string, string>`.

---

## 4. Identity, auth and permissions (`src/types/auth.ts`)

### 4.1 Entities

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `User` | `id` | `UUID` | |
| | `full_name` | `string` | 2–80 chars |
| | `email` | `string` | Unique, case-insensitive |
| | `phone` | `string \| null` | |
| | `avatar_url` | `string \| null` | |
| | `created_at` | `ISODateTime` | |
| `UserSummary` | `id`, `full_name`, `email` | | Embedded in `BusinessMember.user` |
| `AuthTokens` | `access_token` | `string` | JWT |
| | `refresh_token` | `string` | Opaque / rotating |
| | `token_type` | `"Bearer"` | Literal |
| | `expires_in` | `number` | Access-token lifetime in seconds |
| `AuthSession` | `user` | `User` | |
| | `tokens` | `AuthTokens` | Response of login and register |
| `MessageResponse` | `message` | `string` | Generic acknowledgement |

### 4.2 Payloads

| Type | Fields | Validation (Zod schema in `src/schemas/auth.ts` unless noted) |
| --- | --- | --- |
| `LoginPayload` | `email`, `password` | `loginSchema`: valid email (trimmed), password required; optional `remember` checkbox is form-only and not sent |
| `RegisterPayload` | `full_name`, `email`, `password` | `registerSchema`: `full_name` 2–80; valid email; password 8–72 chars with ≥ 1 letter and ≥ 1 digit; `confirm_password` must match; `accept_terms` must be `true` (form-only fields `confirm_password` and `accept_terms` are not sent) |
| `ForgotPasswordPayload` | `email` | `forgotPasswordSchema`: valid email |
| `RefreshPayload` | `refresh_token` | — |
| `ProfileUpdatePayload` | `full_name?`, `phone?: string \| null`, `avatar_url?: string \| null` | All optional (PATCH) |
| `ChangePasswordPayload` | `current_password`, `new_password` | `new_password` follows the password rule |
| `UserListParams` | extends `PaginationParams`: `search?` | Reserved for member pickers |

### 4.3 `AuthService`

| Method | Request → Response |
| --- | --- |
| `login(payload: LoginPayload)` | → `Promise<AuthSession>` |
| `register(payload: RegisterPayload)` | → `Promise<AuthSession>` |
| `forgotPassword(payload: ForgotPasswordPayload)` | → `Promise<MessageResponse>` |
| `refresh(payload: RefreshPayload)` | → `Promise<AuthTokens>` |
| `logout()` | → `Promise<MessageResponse>` |
| `getProfile()` | → `Promise<User>` |
| `updateProfile(payload: ProfileUpdatePayload)` | → `Promise<User>` |
| `changePassword(payload: ChangePasswordPayload)` | → `Promise<MessageResponse>` |

Preview behaviour of the mock (`services/mock/auth.mock.ts`): login succeeds only for the demo
credentials; register rejects the demo email with `EMAIL_ALREADY_EXISTS` and otherwise creates an
in-memory profile; `forgotPassword` always succeeds with a message stating no email was sent;
`changePassword` throws `DEMO_NOT_AVAILABLE`; tokens are non-functional `demo-access.*` /
`demo-refresh.*` placeholders.

---

## 5. Businesses and memberships (`src/types/business.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `Business` | `id` | `UUID` | |
| | `name` | `string` | 2–120 chars |
| | `business_type` | `BusinessType` | |
| | `currency` | `CurrencyCode` | Default `BDT` |
| | `timezone` | `string` | IANA name, default `Asia/Dhaka` |
| | `phone` | `string \| null` | |
| | `address` | `string \| null` | |
| | `logo_url` | `string \| null` | |
| | `invoice_prefix` | `string` | Uppercase, 1–12 chars, e.g. `NT` |
| | `low_stock_threshold_default` | `number` | Integer ≥ 0, default used when adding products |
| | `created_at`, `updated_at` | `ISODateTime` | |
| `BusinessSummary` | `id`, `name`, `business_type`, `currency`, `logo_url` | | Compact business embedded in memberships |
| `BusinessMembership` | `id` | `UUID` | Membership id |
| | `business_id`, `user_id` | `UUID` | |
| | `role` | `BusinessRole` | `owner \| manager \| staff \| viewer` |
| | `status` | `MembershipStatus` | |
| | `is_default` | `boolean` | At most one per user |
| | `created_at` | `ISODateTime` | |
| | `business` | `BusinessSummary` | |
| `BusinessMember` | `id`, `business_id` | `UUID` | |
| | `user` | `UserSummary` | |
| | `role` | `BusinessRole` | |
| | `status` | `MembershipStatus` | `invited` until the invite is accepted |
| | `created_at` | `ISODateTime` | |

### Payloads

| Type | Fields | Notes |
| --- | --- | --- |
| `BusinessCreatePayload` | `name`, `business_type`, `currency?`, `phone?: string \| null`, `address?: string \| null`, `invoice_prefix?` | Creator becomes Owner |
| `BusinessUpdatePayload` | `name?`, `business_type?`, `currency?`, `timezone?`, `phone?`, `address?`, `logo_url?`, `invoice_prefix?`, `low_stock_threshold_default?` | Owner only |
| `MemberInvitePayload` | `email`, `role: Exclude<BusinessRole, "owner">` | Owner cannot be invited through the API |
| `MemberUpdatePayload` | `role: Exclude<BusinessRole, "owner">` | |
| `BusinessListParams` | extends `PaginationParams`: `search?`, `status?: MembershipStatus` | Used as member-list filters |

### `BusinessService`

| Method | Request → Response |
| --- | --- |
| `listMine()` | → `Promise<BusinessMembership[]>` (active memberships of the caller) |
| `get(businessId)` | → `Promise<Business>` |
| `create(payload: BusinessCreatePayload)` | → `Promise<Business>` |
| `update(businessId, payload: BusinessUpdatePayload)` | → `Promise<Business>` |
| `listMembers(businessId, params?: BusinessListParams)` | → `Promise<BusinessMember[]>` |
| `inviteMember(businessId, payload: MemberInvitePayload)` | → `Promise<BusinessMember>` |
| `updateMember(businessId, memberId, payload: MemberUpdatePayload)` | → `Promise<BusinessMember>` |
| `removeMember(businessId, memberId)` | → `Promise<void>` |

**Business context in the UI** (`features/business/business-provider.tsx`): `useBusiness()` exposes
`status` (`loading | ready | error`), `memberships`, `activeBusiness` (with its `role`),
`activeMembership`, `switchBusiness(businessId)`, `reload()`, `can(permission)`. The selected business
id is persisted in `localStorage` under `bizmind.activeBusinessId` (`STORAGE_KEYS.activeBusinessId`).

---

## 6. Catalog (`src/types/catalog.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `CategorySummary` | `id`, `name` | | Embedded in product responses |
| `Category` | `id`, `business_id`, `name`, `description: string \| null`, `product_count?: number`, `created_at`, `updated_at` | | `product_count` is read-only aggregate |
| `CategoryPayload` | `name`, `description?: string \| null` | | |
| `Product` | `id`, `business_id` | `UUID` | |
| | `name` | `string` | 1–160 chars |
| | `sku` | `string` | Unique per business, case-insensitive |
| | `category_id` | `UUID \| null` | |
| | `purchase_price` | `DecimalString` | ≥ 0; used for COGS and stock value |
| | `selling_price` | `DecimalString` | ≥ 0 |
| | `current_stock` | `number` | Integer ≥ 0; maintained by the stock ledger |
| | `low_stock_threshold` | `number` | Integer ≥ 0 |
| | `description` | `string \| null` | |
| | `created_at`, `updated_at` | `ISODateTime` | |
| | `category?: CategorySummary \| null` | | Read-only expansion (`include=category`) |
| `ProductPayload` | `name`, `sku`, `category_id: UUID \| null`, `purchase_price`, `selling_price`, `current_stock`, `low_stock_threshold`, `description?: string \| null` | | `current_stock` is accepted on create only; later changes go through stock movements |
| `ProductListParams` | extends `PaginationParams`: `search?`, `category_id?: UUID`, `stock_status?: StockStatus`, `sort?: string` | | Allowed `sort`: `name`, `-name`, `selling_price`, `-selling_price`, `current_stock`, `-current_stock`, `created_at`, `-created_at` |

### Services

| `ProductService` | `CategoryService` |
| --- | --- |
| `list(businessId, params?) → PagedResult<Product>` | `list(businessId) → Category[]` |
| `get(businessId, productId) → Product` | `create(businessId, payload) → Category` |
| `create(businessId, payload: ProductPayload) → Product` | `update(businessId, categoryId, payload: Partial<CategoryPayload>) → Category` |
| `update(businessId, productId, payload: Partial<ProductPayload>) → Product` | `remove(businessId, categoryId) → void` |
| `remove(businessId, productId) → void` | |

Preview status: both are unavailable mocks (`DEMO_NOT_AVAILABLE`) until their milestone.

---

## 7. Sales (`src/types/sales.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `SaleItem` | `id`, `sale_id`, `product_id` | `UUID` | |
| | `product_name`, `sku` | `string` | Snapshots at sale time |
| | `quantity` | `number` | Integer ≥ 1 |
| | `unit_price` | `DecimalString` | Price actually charged per unit |
| | `unit_cost` | `DecimalString` | Product purchase cost at sale time (for COGS) |
| | `line_total` | `DecimalString` | `quantity × unit_price` |
| `Sale` | `id`, `business_id` | `UUID` | |
| | `invoice_number` | `string` | Unique per business |
| | `sale_date` | `ISODate` | Business-local calendar date |
| | `customer_name` | `string \| null` | |
| | `total_amount` | `DecimalString` | Sum of line totals before sale-level discount |
| | `discount` | `DecimalString` | ≥ 0, ≤ `total_amount` |
| | `net_amount` | `DecimalString` | `total_amount − discount` |
| | `payment_method` | `PaymentMethod` | |
| | `status` | `SaleStatus` | |
| | `notes` | `string \| null` | |
| | `created_by` | `UUID \| null` | |
| | `created_at`, `updated_at` | `ISODateTime` | |
| | `sale_items` | `SaleItem[]` | Always present on `Sale` |
| `SaleSummary` | `id`, `invoice_number`, `sale_date`, `customer_name`, `total_amount`, `discount`, `net_amount`, `payment_method`, `status`, `items_count: number`, `created_at?` | | List / recent-transactions row |
| `SaleItemCreatePayload` | `product_id`, `quantity`, `unit_price?: DecimalString` | | Omitted price defaults to product `selling_price` |
| `SaleCreatePayload` | `sale_date?`, `customer_name?: string \| null`, `items: SaleItemCreatePayload[]`, `discount?: DecimalString`, `payment_method`, `status?: "completed" \| "pending"`, `notes?: string \| null` | | `items` ≥ 1 |

### `SaleService`

| Method | Request → Response |
| --- | --- |
| `list(businessId, params?: SaleListParams)` | → `Promise<PagedResult<SaleSummary>>` |
| `get(businessId, saleId)` | → `Promise<Sale>` |
| `create(businessId, payload: SaleCreatePayload)` | → `Promise<Sale>` |
| `refund(businessId, saleId)` | → `Promise<Sale>` (status becomes `refunded`) |
| `getInvoice(businessId, saleId)` | → `Promise<{ invoice_url: string; invoice_number: string }>` |

`SaleListParams`: extends `PaginationParams` with `date_from?`, `date_to?` (`ISODate`),
`status?: SaleStatus`, `payment_method?: PaymentMethod`, `search?`,
`sort?: "-sale_date" | "sale_date" | "-net_amount" | "net_amount"`.

---

## 8. Expenses (`src/types/expenses.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `ExpenseCategorySummary` | `id`, `name` | | Embedded in expenses |
| `ExpenseCategory` | `id`, `business_id`, `name`, `description: string \| null`, `expense_count?: number`, `created_at`, `updated_at` | | |
| `ExpenseCategoryPayload` | `name`, `description?: string \| null` | | |
| `Expense` | `id`, `business_id`, `category_id` | `UUID` | |
| | `description` | `string` | 1–300 chars |
| | `amount` | `DecimalString` | > 0 |
| | `expense_date` | `ISODate` | Not in the future |
| | `payment_method` | `PaymentMethod` | |
| | `reference` | `string \| null` | |
| | `created_at`, `updated_at` | `ISODateTime` | |
| | `category?: ExpenseCategorySummary \| null` | | Read-only expansion |
| `ExpensePayload` | `category_id`, `description`, `amount`, `expense_date`, `payment_method`, `reference?: string \| null` | | |
| `ExpenseListParams` | extends `PaginationParams`: `date_from?`, `date_to?`, `category_id?`, `payment_method?`, `search?`, `sort?: "-expense_date" \| "expense_date" \| "-amount" \| "amount"` | | |
| `ExpenseBreakdownItem` | `category_id: UUID`, `name: string`, `amount: DecimalString`, `share_percent: number` | | `by_category` entry |
| `ExpenseSummary` | `range: { from: ISODate; to: ISODate }` | | |
| | `total_amount` | `DecimalString` | |
| | `transaction_count` | `number` | |
| | `by_category` | `ExpenseBreakdownItem[]` | Sorted by amount descending |
| | `monthly` | `{ month: string; amount: DecimalString }[]` | `month` is `YYYY-MM` |

### `ExpenseService`

| Method | Request → Response |
| --- | --- |
| `list(businessId, params?)` | → `PagedResult<Expense>` |
| `get(businessId, expenseId)` | → `Expense` |
| `create(businessId, payload: ExpensePayload)` | → `Expense` |
| `update(businessId, expenseId, payload: Partial<ExpensePayload>)` | → `Expense` |
| `remove(businessId, expenseId)` | → `void` |
| `summary(businessId, params?: { date_from?: ISODate; date_to?: ISODate })` | → `ExpenseSummary` |
| `listCategories(businessId)` | → `ExpenseCategory[]` |
| `createCategory(businessId, payload: ExpenseCategoryPayload)` | → `ExpenseCategory` |
| `updateCategory(businessId, categoryId, payload: Partial<ExpenseCategoryPayload>)` | → `ExpenseCategory` |
| `removeCategory(businessId, categoryId)` | → `void` |

---

## 9. Inventory (`src/types/inventory.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `StockMovementProduct` | `id`, `name`, `sku` | | Embedded product summary |
| `StockMovement` | `id`, `business_id`, `product_id` | `UUID` | |
| | `movement_type` | `StockMovementType` | |
| | `quantity` | `number` | Positive for `in`/`out`/`sale`/`return`/`opening`; signed non-zero delta for `adjustment` |
| | `unit_cost` | `DecimalString \| null` | |
| | `reference_type` | `StockReferenceType` | `null` for opening/manual without reference |
| | `reference_id` | `UUID \| null` | Sale id for `sale`/`return` |
| | `note` | `string \| null` | Required for adjustments |
| | `occurred_at` | `ISODateTime` | |
| | `created_by` | `UUID \| null` | |
| | `created_at` | `ISODateTime` | |
| | `product?` | `StockMovementProduct` | Included in movement list responses |
| `StockMovementCreatePayload` | `product_id`, `movement_type: "in" \| "out" \| "adjustment"`, `quantity: number`, `unit_cost?: DecimalString \| null`, `note?: string \| null`, `occurred_at?: ISODateTime` | | `quantity` positive for in/out, signed non-zero for adjustment |
| `StockMovementListParams` | extends `PaginationParams`: `product_id?`, `movement_type?: StockMovementType`, `date_from?`, `date_to?`, `sort?: "-occurred_at" \| "occurred_at"` | | Dates apply to `occurred_at` in business timezone |
| `LowStockAlert` | `product_id`, `name`, `sku`, `current_stock`, `low_stock_threshold`, `status: "low_stock" \| "out_of_stock"` | | Shared by dashboard, inventory and notifications |
| `InventorySummary` | `total_products`, `in_stock`, `low_stock`, `out_of_stock` | `number` | Active products only |
| | `stock_value` | `DecimalString` | `Σ current_stock × purchase_price` |
| | `low_stock_products` | `LowStockAlert[]` | Most urgent first |
| `StockLevelRow` | `product_id`, `name`, `sku`, `category_name: string \| null`, `current_stock`, `low_stock_threshold`, `status: StockStatus`, `stock_value: DecimalString` | | Row of the stock levels table |
| `StockLevelListParams` | extends `PaginationParams`: `search?`, `status?: StockStatus`, `category_id?`, `sort?: "name" \| "-name" \| "current_stock" \| "-current_stock" \| "-stock_value"` | | |

### `InventoryService`

| Method | Request → Response |
| --- | --- |
| `summary(businessId)` | → `Promise<InventorySummary>` |
| `listStock(businessId, params?: StockLevelListParams)` | → `Promise<PagedResult<StockLevelRow>>` |
| `listMovements(businessId, params?: StockMovementListParams)` | → `Promise<PagedResult<StockMovement>>` |
| `recordMovement(businessId, payload: StockMovementCreatePayload)` | → `Promise<StockMovement>` |

---

## 10. Data import (`src/types/imports.ts`)

| Type | Fields | Notes |
| --- | --- | --- |
| `ImportColumnMapping` | `Record<string, string \| null>` | System field name → uploaded column header (or `null` when unmapped) |
| `ImportJob` | `id`, `business_id`, `entity_type: ImportEntityType`, `file_name: string`, `file_type: ImportFileType`, `file_size_bytes: number`, `status: ImportJobStatus`, `total_rows`, `valid_rows`, `error_rows`, `duplicate_rows`, `imported_rows` (all `number`), `created_at: ISODateTime`, `completed_at: ISODateTime \| null` | Summary record only; never includes the stored file |
| `ImportPreview` | `job_id: UUID`, `entity_type: ImportEntityType`, `columns: string[]`, `sample_rows: Record<string, string \| number \| null>[]`, `total_rows: number` | Headers and up to 10 sample rows |
| `ImportRowIssue` | `row_number: number`, `field: string`, `code: string`, `message: string`, `value?: string \| null` | `row_number` is the spreadsheet row (header = 1) |
| `ImportDuplicate` | `row_number: number`, `key: string`, `field: string`, `existing_record_id: UUID \| null`, `reason: string` | |
| `ImportPreviewRow` | `row_number: number`, `data: Record<string, string \| number \| null>`, `status: ImportRowStatus`, `errors: ImportRowIssue[]` | |
| `ImportValidationResult` | `job_id: UUID`, `status: "validated" \| "failed"`, `summary: { total_rows, valid_rows, error_rows, duplicate_rows }`, `issues: ImportRowIssue[]`, `duplicates: ImportDuplicate[]`, `rows: ImportPreviewRow[]` | Response of `validate` |
| `ImportCommitPayload` | `mapping: ImportColumnMapping`, `duplicate_strategy: ImportDuplicateStrategy` | Body of `commit` |
| `ImportResult` | `job_id: UUID`, `status: "completed" \| "failed"`, `imported_rows`, `skipped_rows`, `failed_rows` (`number`), `completed_at: ISODateTime`, `errors?: ImportRowIssue[]` | Response of `commit` |
| `ImportHistoryParams` | extends `PaginationParams`: `entity_type?: ImportEntityType`, `status?: ImportJobStatus` | Filters for `listJobs` |

### `ImportService` (the eight-step workflow)

| Step | Method | Request → Response |
| --- | --- | --- |
| 1 Upload | `upload(businessId, file: File, entityType: ImportEntityType)` | multipart `file` + `entity_type` → `Promise<ImportJob>` |
| 2 Preview | `preview(businessId, jobId)` | → `Promise<ImportPreview>` |
| 3–5 Map & validate | `validate(businessId, jobId, payload: { mapping: ImportColumnMapping })` | → `Promise<ImportValidationResult>` |
| 6–7 Commit | `commit(businessId, jobId, payload: ImportCommitPayload)` | → `Promise<ImportResult>` |
| 8 History | `listJobs(businessId, params?: ImportHistoryParams)` | → `Promise<PagedResult<ImportJob>>` |
| 8 Detail | `getJob(businessId, jobId)` | → `Promise<ImportJob>` |

---

## 11. Dashboard and analytics (`src/types/analytics.ts`)

### 11.1 Dashboard request

| Type | Fields | Notes |
| --- | --- | --- |
| `DashboardQuery` | `preset: DashboardPreset`, `from?: ISODate`, `to?: ISODate` | `from`/`to` required when `preset = "custom"`, inclusive |

### 11.2 Dashboard response pieces

| Type | Fields | Notes |
| --- | --- | --- |
| `KpiMetric` | `value: DecimalString` (integer string for counts), `change_percent: number`, `trend: TrendDirection`, `comparison_label: string`, `hint?: string` | `comparison_label` e.g. "vs previous 7 days" |
| `SalesTrendPoint` | `label: string`, `period_start?: ISODate`, `revenue: DecimalString`, `orders: number` | |
| `SalesTrends` | `daily: SalesTrendPoint[]` (14 points), `weekly: SalesTrendPoint[]` (8 points), `monthly: SalesTrendPoint[]` (6 points) | Rolling windows anchored on today (business timezone); independent of the selected range |
| `PeriodComparisonPoint` | `label: string`, `revenue: DecimalString`, `expenses: DecimalString`, `profit: DecimalString` | One bucket per day/week/month depending on range length; `profit = revenue − expenses` (operating view) |
| `TopProduct` | `product_id: UUID`, `name: string`, `sku: string`, `units_sold: number`, `revenue: DecimalString`, `share_percent: number` | Top 5 in the mock |
| `CategorySales` | `category_id: UUID \| null`, `name: string`, `revenue: DecimalString`, `share_percent: number` | `null` id = uncategorised |
| `InventoryStatusSummary` | `in_stock: number`, `low_stock: number`, `out_of_stock: number`, `total_products: number` | |
| `BusinessInsight` | `id: string`, `category: InsightCategory`, `title: string`, `description: string`, `metric_label?: string`, `metric_value?: string` | Display card content |

### 11.3 `DashboardOverview`

| Field | Type | Notes |
| --- | --- | --- |
| `business_id` | `UUID` | Echoes the tenant |
| `range` | `{ preset: DashboardPreset; from: ISODate; to: ISODate; label: string }` | `label` is display-ready |
| `currency` | `CurrencyCode` | Business currency at generation time |
| `generated_at` | `ISODateTime` | Used for "Last updated" |
| `kpis` | `{ total_revenue: KpiMetric; net_profit: KpiMetric; total_expenses: KpiMetric; total_orders: KpiMetric; products_in_stock: KpiMetric }` | Key KPI set. Range values: revenue, net profit, expenses and orders for the selected range; `products_in_stock` is a current snapshot. Each carries its own `comparison_label` |
| `sales_trends` | `SalesTrends` | |
| `period_comparison` | `PeriodComparisonPoint[]` | Revenue vs expenses and profit trend charts |
| `top_products` | `TopProduct[]` | Ordered by revenue descending |
| `category_sales` | `CategorySales[]` | Ordered by revenue descending |
| `inventory_status` | `InventoryStatusSummary` | |
| `low_stock_alerts` | `LowStockAlert[]` | |
| `recent_transactions` | `SaleSummary[]` | Newest first |
| `insights` | `BusinessInsight[]` | 2–4 items |
| `insights_source` | `"demo" \| "ai"` | `"demo"` = authored sample content; the UI labels it "Sample insights — not live AI". Real backend always returns `"ai"` |
| `DashboardService.getOverview(businessId, query)` | | → `Promise<DashboardOverview>` |

### 11.4 Reports

| Type | Fields | Notes |
| --- | --- | --- |
| `ReportParams` | `date_from?: ISODate`, `date_to?: ISODate`, `group_by?: "day" \| "week" \| "month"`, `preset?: "today" \| "7d" \| "30d" \| "month" \| "custom"` | No params = last 30 days |
| `ExportRequestParams` | extends `ReportParams`: `format: ReportFormat` | |
| `ReportColumn` | `key: string`, `label: string`, `data_type: ReportColumnType`, `align?: "left" \| "right" \| "center"` | |
| `ReportTable` | `columns: ReportColumn[]`, `rows: Record<string, string \| number \| null>[]`, `totals?: Record<string, string \| number \| null>` | |
| `ReportSummaryItem` | `key: string`, `label: string`, `value: string`, `format: "currency" \| "number" \| "percent" \| "text"`, `change_percent?: number` | |
| `ReportChartSeries` | `name: string`, `data: number[]` | Aligned with `chart.labels` |
| `ReportDocument` | `report_type: ReportType`, `title: string`, `generated_at: ISODateTime`, `currency: CurrencyCode`, `range: { from: ISODate; to: ISODate; group_by: "day" \| "week" \| "month" }`, `summary: ReportSummaryItem[]`, `table: ReportTable`, `chart: { labels: string[]; series: ReportChartSeries[] } \| null`, `notes: string[]` | Uniform envelope for every report; keys per report in `API_CONTRACT.md §10.2` |
| `ExportResult` | `report_type: ReportType`, `format: ReportFormat`, `file_name: string`, `download_url: string`, `expires_at: ISODateTime` | |

### 11.5 `AnalyticsService`

| Method | Request → Response |
| --- | --- |
| `getSalesReport(businessId, params?: ReportParams)` | → `Promise<ReportDocument>` (`report_type: "sales"`) |
| `getProfitLossReport(businessId, params?: ReportParams)` | → `Promise<ReportDocument>` (`"profit_loss"`) |
| `getExpenseReport(businessId, params?: ReportParams)` | → `Promise<ReportDocument>` (`"expenses"`) |
| `getProductPerformance(businessId, params?: ReportParams)` | → `Promise<ReportDocument>` (`"product_performance"`) |
| `getInventoryReport(businessId)` | → `Promise<ReportDocument>` (`"inventory"`, current snapshot) |
| `getMonthlyComparison(businessId, params?: { months?: number })` | → `Promise<ReportDocument>` (`"monthly_comparison"`, default 6 months, 1–24) |
| `exportReport(businessId, reportType: ReportType, params: ExportRequestParams)` | → `Promise<ExportResult>` |

---

## 12. AI Business Assistant (`src/types/assistant.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `AssistantMessage` | `id`, `conversation_id` | `UUID` | |
| | `role` | `AssistantMessageRole` | |
| | `content` | `string` | Plain text / light markdown |
| | `language` | `AssistantLanguage` | |
| | `status` | `AssistantMessageStatus` | |
| | `created_at` | `ISODateTime` | |
| | `metadata?` | `{ provider?: string; model?: string; source?: "llm" \| "demo" \| "rules"; intent?: string; data_as_of?: ISODateTime }` | `source: "demo"` marks sample content that is not an LLM reply |
| `AssistantConversation` | `id`, `business_id`, `title: string`, `language: AssistantLanguage`, `created_at`, `updated_at`, `last_message_preview?: string` | | List item |
| `AssistantConversationDetail` | extends `AssistantConversation`: `messages: AssistantMessage[]` | | Chronological |
| `SendAssistantMessagePayload` | `conversation_id?: UUID \| null`, `message: string`, `language: AssistantLanguage` | | `null`/omitted starts a new conversation |
| `AssistantReply` | `conversation_id: UUID`, `user_message: AssistantMessage`, `assistant_message: AssistantMessage`, `suggested_follow_ups: string[]` | | |

### `AssistantService`

| Method | Request → Response |
| --- | --- |
| `listConversations(businessId, params?: AssistantConversationListParams)` | → `Promise<PagedResult<AssistantConversation>>` |
| `getConversation(businessId, conversationId)` | → `Promise<AssistantConversationDetail>` |
| `sendMessage(businessId, payload: SendAssistantMessagePayload)` | → `Promise<AssistantReply>` |
| `deleteConversation(businessId, conversationId)` | → `Promise<void>` |

`AssistantConversationListParams`: extends `PaginationParams` with `search?`.

---

## 13. Notifications (`src/types/notifications.ts`)

| Type | Field | Type | Notes |
| --- | --- | --- | --- |
| `Notification` | `id`, `business_id` | `UUID` | |
| | `user_id` | `UUID \| null` | Recipient; `null` = visible to all members (read-only for everyone) |
| | `type` | `NotificationType` | |
| | `title` | `string` | |
| | `message` | `string` | |
| | `link` | `string \| null` | In-app route, e.g. `/dashboard/inventory` |
| | `is_read` | `boolean` | |
| | `created_at` | `ISODateTime` | |
| | `read_at` | `ISODateTime \| null` | |
| `NotificationBadge` | `unread_count: number`, `latest: Notification[]` | | Topbar summary |
| `NotificationListParams` | extends `PaginationParams`: `is_read?: boolean`, `type?: NotificationType` | | |

### `NotificationService`

| Method | Request → Response |
| --- | --- |
| `list(businessId, params?: NotificationListParams)` | → `Promise<PagedResult<Notification>>` |
| `getBadge(businessId)` | → `Promise<NotificationBadge>` |
| `markRead(businessId, notificationId)` | → `Promise<Notification>` |
| `markAllRead(businessId)` | → `Promise<{ updated_count: number }>` |
| `remove(businessId, notificationId)` | → `Promise<void>` |

---

## 14. Form schemas (Zod, `src/schemas/`)

| Schema | Fields and rules |
| --- | --- |
| `loginSchema` | `email` valid (trimmed), `password` non-empty, `remember?: boolean` |
| `registerSchema` | `full_name` 2–80 (trimmed), `email` valid, `password` 8–72 with ≥ 1 letter and ≥ 1 digit, `confirm_password` must equal `password`, `accept_terms` literal `true` |
| `forgotPasswordSchema` | `email` valid |
| `contactSchema` | `name` 2–80 (trimmed), `email` valid ≤ 160, `business_type` one of `clothing`, `grocery`, `electronics`, `general_retail`, `other`, `message` 10–1,000 chars (trimmed) |

Form values use the same snake_case field names as the API payloads so they can be sent after trimming
unrelated form-only fields (`remember`, `confirm_password`, `accept_terms`).

---

## 15. Preview (mock) data constants

Defined in `src/services/mock/data/businesses.ts` and `src/config/demo.ts`:

| Constant | Value |
| --- | --- |
| Demo user | `Nusrat Jahan` · `owner@bizmind.ai` · id `11111111-1111-4111-8111-111111111111` · phone `+880 1711-234567` |
| Demo credentials | `DEMO_CREDENTIALS.email = "owner@bizmind.ai"`, `DEMO_CREDENTIALS.password = "Demo@1234"` |
| Storage key | `STORAGE_KEYS.activeBusinessId = "bizmind.activeBusinessId"` |
| Business 1 | `Nova Threads` · id `b0000000-0000-4000-8000-000000000001` · `clothing` · BDT · `Asia/Dhaka` · prefix `NT` · threshold 8 · role **owner** (`is_default: true`) |
| Business 2 | `Green Basket Grocery` · id `b0000000-0000-4000-8000-000000000002` · `grocery` · BDT · `Asia/Dhaka` · prefix `GB` · threshold 15 · role **manager** |

Mock service status by module (selected via `NEXT_PUBLIC_DATA_SOURCE`):

| Service | Mock behaviour |
| --- | --- |
| `authService` | Working demo mock (see §4.3) |
| `businessService` | Working: memberships, business profile read/update (in-memory copy), member list |
| `dashboardService` | Working: deterministic seeded overview for both demo businesses, validated ranges |
| `notificationService` | Working: seeded per business, read state shared with the bell via an in-memory store |
| `productService`, `categoryService`, `saleService`, `expenseService`, `inventoryService`, `importService`, `analyticsService`, `assistantService` | Reject every call with `ApiError { code: "DEMO_NOT_AVAILABLE", status: 501 }` (`services/mock/stubs.ts`) |

---

## 16. Type → API → Database cross-reference

| TypeScript type | API envelope `data` | Oracle table(s) |
| --- | --- | --- |
| `User` | `AuthSession.user`, `GET/PATCH /auth/me` | `users` |
| `AuthTokens` | `AuthSession.tokens`, `/auth/refresh` | `refresh_tokens` (hash only) |
| `Business` | `/businesses/{id}` | `businesses` |
| `BusinessMembership` | `GET /me/businesses` | `business_members` + `businesses` |
| `BusinessMember` | `…/members` | `business_members` + `users` |
| `Category` | `…/categories` | `categories` |
| `Product` | `…/products` | `products` |
| `Sale`, `SaleSummary`, `SaleItem` | `…/sales` | `sales`, `sale_items` |
| `ExpenseCategory`, `Expense` | `…/expenses`, `…/expense-categories` | `expense_categories`, `expenses` |
| `StockMovement`, `StockLevelRow`, `InventorySummary`, `LowStockAlert` | `…/inventory` | `stock_movements`, `products` (derived) |
| `ImportJob`, `ImportPreview`, `ImportValidationResult`, `ImportResult` | `…/imports` | `import_jobs` (preview/validation stored as JSON) |
| `DashboardOverview` | `…/dashboard/overview` | Derived from `sales`, `sale_items`, `expenses`, `products` |
| `ReportDocument`, `ExportResult` | `…/reports` | Derived (plus export artefact storage) |
| `Notification` | `…/notifications` | `notifications` |
| `AssistantConversation*`, `AssistantMessage`, `AssistantReply` | `…/assistant` | `assistant_conversations`, `assistant_messages` |

---

## 17. Naming conventions

- **Transport and database:** `snake_case` throughout; enum values lower-case snake_case.
- **TypeScript types and React components:** `PascalCase`; functions, variables and service methods
  `camelCase`; file names `kebab-case.ts(x)`.
- **Money fields** end in `_price`, `_amount`, `_cost`, `_value` or `revenue`/`profit` and are
  `DecimalString` in transport. Counts end in `_count` or are plain plurals (`orders`, `units_sold`).
- **Date fields** ending in `_date` are `ISODate`; fields ending in `_at` are `ISODateTime`.
- **Boolean fields** start with `is_`, `has_` or `accept_` (`is_read`, `is_default`, `is_active`,
  `accept_terms`).
- **New fields** must be added to `frontend/src/types/`, this document, `API_CONTRACT.md`, and (when
  persisted) `DATABASE_DESIGN.md` in the same change.
