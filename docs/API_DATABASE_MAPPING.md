# BizMind AI — API ↔ Database Mapping

> Compatibility authority: `docs/API_COMPATIBILITY_SPEC.md`. This mapping must preserve the existing frontend envelopes and must represent invited memberships with a nullable user summary.

| | |
| --- | --- |
| **Status** | Field-level mapping between the existing frontend types/services, `API_CONTRACT.md`, and the final Oracle schema (`database/TABLE_SPECIFICATION.md`) |
| **Audience** | Codex (backend implementation), frontend maintainers, reviewers |
| **Authority** | Application schema changes: Django models and migrations. Schema design reference: [`database/TABLE_SPECIFICATION.md`](../database/TABLE_SPECIFICATION.md) + [`database/FINAL_ERD.md`](../database/FINAL_ERD.md). HTTP: [`API_CONTRACT.md`](../API_CONTRACT.md). Frontend fields: `frontend/src/types/*.ts` and `frontend/src/services/api/*.api.ts` |
| **Rule** | No field is invented, renamed or silently dropped. Mismatches are listed in §5–§6; unresolved product/API questions are **PENDING DECISION** |

Every mapping below was checked against the actual TypeScript interfaces in `frontend/src/types/` and
the endpoint paths in `frontend/src/services/api/*.api.ts` (the service layer already implements the
endpoint list in `API_CONTRACT.md §12`). Where the schema stores extra internal columns (secrets,
flags, hashes), they are marked **internal / not exposed**.

---

## 1. How to read the mappings

- `table.column` = Oracle column in `TABLE_SPECIFICATION.md`.
- "Derived" = computed by the service from other rows; never stored as its own column.
- "Snapshot" = copied into the row at write time so history is stable.
- "Internal" = exists in the database but is not part of the API response.
- JSON field names are **snake_case**, identical to the frontend TypeScript field names.

### 1.1 Value conversion rules

| Frontend type | JSON wire format | Oracle storage | Conversion rule |
| --- | --- | --- | --- |
| `UUID` | lower-case UUID string | `VARCHAR2(36)` | `str(uuid.uuid4())`; never a number/sequence |
| `ISODate` | `"YYYY-MM-DD"` | `DATE` at midnight (`TRUNC`) | No timezone conversion; business-local calendar date |
| `ISODateTime` | ISO-8601 UTC with `Z` | `TIMESTAMP WITH TIME ZONE` | Serialise UTC; parse incoming ISO-8601 with `Z`/offset |
| `DecimalString` | fixed 2-dp string, e.g. `"1250.50"` | `NUMBER(12,2)` / `NUMBER(12,0)` | `Decimal` → 2-dp string; never floats |
| integer number fields | JSON number | `NUMBER(12,0)` | e.g. `current_stock`, `low_stock_threshold`, `quantity`, `file_size_bytes`, counts |
| boolean | JSON `true`/`false` | `NUMBER(1)` `0`/`1` | Enums/lower-case strings stored as `VARCHAR2` |
| nullable text | string or `null` | `VARCHAR2(n CHAR)` nullable | Empty string handling per validator (trim; usually null) |

`change_percent`, `share_percent`, `net_margin`, `trend` values are JSON numbers/strings computed at
read time, not stored.

---

## 2. Service → endpoint → tables matrix

| Frontend service (`@/services`) | Method → endpoint | Primary tables read/written |
| --- | --- | --- |
| `authService` | `register` `POST /auth/register`; `login` `POST /auth/login`; `refresh` `POST /auth/refresh`; `logout` `POST /auth/logout`; `forgotPassword` `POST /auth/forgot-password`; `changePassword` `POST /auth/change-password`; `getProfile` `GET /auth/me`; `updateProfile` `PATCH /auth/me` | `users`, `refresh_tokens`, `password_reset_tokens` |
| `businessService` | `listMine` `GET /me/businesses`; `create` `POST /businesses`; `get` `GET /businesses/{id}`; `update` `PATCH /businesses/{id}`; `listMembers` `GET /businesses/{id}/members`; `inviteMember` `POST /businesses/{id}/members`; `updateMember` `PATCH …/members/{member_id}`; `removeMember` `DELETE …/members/{member_id}` | `businesses`, `business_members` (+ `users` join for member user summary) |
| `dashboardService` | `getOverview` `GET /businesses/{id}/dashboard/overview` | Reads `businesses`, `sales`, `sale_items`, `products`, `expenses` (+ `categories`); nothing written |
| `productService` | `list` `GET …/products`; `get` `GET …/products/{id}`; `create` `POST …/products`; `update` `PATCH …/products/{id}`; `remove` `DELETE …/products/{id}` | `products`, `categories` (join), `sale_items` (delete guard), `stock_movements` (opening insert/cascade delete), `notifications` (+ receipts) |
| `categoryService` | `list` `GET …/categories`; `create` `POST …/categories`; `update` `PATCH …/categories/{id}`; `remove` `DELETE …/categories/{id}` | `categories`, `products` (count, null-out on delete) |
| `saleService` | `list` `GET …/sales`; `get` `GET …/sales/{id}`; `create` `POST …/sales`; `refund` `POST …/sales/{id}/refund`; `getInvoice` `GET …/sales/{id}/invoice` | `sales`, `sale_items`, `document_sequences`, `products` (lock/update), `stock_movements`, `notifications` (+ receipts); invoice PDF not persisted |
| `expenseService` | `list`/`get`/`create`/`update`/`remove` `…/expenses…`; `summary` `GET …/expenses/summary`; `listCategories`/`createCategory`/`updateCategory`/`removeCategory` `…/expense-categories…` | `expenses`, `expense_categories` |
| `inventoryService` | `summary` `GET …/inventory/summary`; `listStock` `GET …/inventory/stock`; `listMovements` `GET …/inventory/movements`; `recordMovement` `POST …/inventory/movements` | `products` (view `v_product_stock_status`), `stock_movements`, `categories` (name join), `notifications` (+ receipts) |
| `importService` | `upload` `POST …/imports`; `preview` `GET …/imports/{id}/preview`; `validate` `POST …/imports/{id}/validate`; `commit` `POST …/imports/{id}/commit`; `listJobs` `GET …/imports`; `getJob` `GET …/imports/{id}` | `import_jobs` + all target tables on commit (`products`, `categories`, `stock_movements`, `expenses`, `expense_categories`, `sales`, `sale_items`, `document_sequences`, `notifications`); raw file in private object storage |
| `analyticsService` | `getSalesReport` `GET …/reports/sales`; `getProfitLossReport` `…/reports/profit-loss`; `getExpenseReport` `…/reports/expenses`; `getProductPerformance` `…/reports/product-performance`; `getInventoryReport` `…/reports/inventory`; `getMonthlyComparison` `…/reports/monthly-comparison`; `exportReport` `GET …/reports/{report_type}/export` | Same read sources as dashboard; exports generated on demand (no table) |
| `assistantService` | `listConversations` `GET …/assistant/conversations`; `getConversation` `GET …/assistant/conversations/{id}`; `sendMessage` `POST …/assistant/messages`; `deleteConversation` `DELETE …/assistant/conversations/{id}` | `assistant_conversations`, `assistant_messages`; context reads tenant business tables; no follow-up persistence |
| `notificationService` | `list` `GET …/notifications`; `getBadge` `GET …/notifications/badge`; `markRead` `POST …/notifications/{id}/read`; `markAllRead` `POST …/notifications/read-all`; `remove` `DELETE …/notifications/{id}` | `notifications`, `notification_receipts` |
| *(no service / no endpoint)* | — | `audit_logs` (internal, **DB-02**); billing tables do not exist (**DB-01**) |

`{id}` in the table means `{business_id}` for the tenant path prefix
`/api/v1/businesses/{business_id}`.

---

## 3. Authentication and session mapping

### 3.1 Endpoints and tables

| Endpoint | Tables | Behaviour summary |
| --- | --- | --- |
| `POST /auth/register` | inserts `users`, root `refresh_tokens` row | `201 AuthSession`; no business |
| `POST /auth/login` | reads `users`; inserts root `refresh_tokens`; updates `users.last_login_at` | `200 AuthSession`; new family per login; rate-limited |
| `POST /auth/refresh` | `refresh_tokens` read/lock/update/insert | `200 AuthTokens`; rotation, reuse detection revokes family |
| `POST /auth/logout` | `refresh_tokens` update `revoked_at`/`revoked_reason='logout'` | `200 MessageResponse`; current family from access token `sid` |
| `POST /auth/forgot-password` | `password_reset_tokens` insert (+ invalidate prior rows) | Always `200 MessageResponse`; completion endpoints **PENDING DECISION API-06** |
| `POST /auth/change-password` | updates `users.password_hash`; updates `refresh_tokens` (revoke other families) | `200 MessageResponse`; decode shows client expects errors `INVALID_CURRENT_PASSWORD` 422 / `VALIDATION_ERROR` 422 |
| `GET /auth/me` | `users` by token `sub` | `200 User` |
| `PATCH /auth/me` | updates `users.full_name`, `phone`, `avatar_url` (+ `updated_at` trigger) | `200 User` |

### 3.2 Frontend type → API → DB

| Frontend field | API field | DB source | Notes |
| --- | --- | --- | --- |
| `User.id` | `id` | `users.id` | UUID string |
| `User.full_name` | `full_name` | `users.full_name` | 2–80 chars in register; trim |
| `User.email` | `email` | `users.email` | Stored/returned lower-case |
| `User.phone` | `phone` | `users.phone` | nullable |
| `User.avatar_url` | `avatar_url` | `users.avatar_url` | nullable |
| `User.created_at` | `created_at` | `users.created_at` | UTC ISO-8601 |
| `UserSummary` (`BusinessMember.user`) | `user` | `users.id`, `users.full_name`, `users.email` join via `business_members.user_id` | **Invited rows have no user** → API-01 |
| `AuthSession.user` / `AuthSession.tokens` | same | as above + tokens | `AuthSession` is the `data` of register/login |
| `AuthTokens.access_token` | `access_token` | *not stored* | Signed JWT; claims `sub`, `sid`, `iat`, `exp`, `jti`, `type` (`API_CONTRACT.md §2` + internal `sid` = `refresh_tokens.family_id`) |
| `AuthTokens.refresh_token` | `refresh_token` | raw value never stored; `refresh_tokens.token_hash = SHA-256(raw)` | Opaque random string, returned once; leaves refresh row has `generation=1`, `parent_token_id=NULL`, `expires_at=now+L` |
| `AuthTokens.token_type` | `token_type` | constant `"Bearer"` | — |
| `AuthTokens.expires_in` | `expires_in` | computed from access token lifetime (default 900 s proposed) | Never stored |
| `MessageResponse.message` | `message` | none | literal server message |

Internal `users` columns never serialized: `password_hash`, `is_active`, `email_verified_at`,
`last_login_at`, `updated_at`. Internal `refresh_tokens` columns never serialized: all of them
(`family_id` appears only inside the access token's `sid` claim). `password_reset_tokens`: all
internal.

Password-reset completion and email verification have columns (`password_reset_tokens.*`,
`users.email_verified_at`) but no endpoints **PENDING DECISION API-06**.

---

## 4. Businesses and memberships

### 4.1 `Business` (`GET /businesses/{id}`, `POST /businesses`, `PATCH /businesses/{id}`)

| Frontend/API field | DB column | Write rule |
| --- | --- | --- |
| `id` | `businesses.id` | server-generated UUID |
| `name` | `businesses.name` | required 2–120 on create; trim |
| `business_type` | `businesses.business_type` | enum `clothing/grocery/electronics/general_retail/other` |
| `currency` | `businesses.currency` | enum 7 codes; default `BDT` on create; display-only change |
| `timezone` | `businesses.timezone` | server default `Asia/Dhaka` on create; IANA validated on PATCH |
| `phone`, `address`, `logo_url` | same | nullable; lengths ≤ 30 / 400 / 500 |
| `invoice_prefix` | `businesses.invoice_prefix` | 1–12 upper-case; server-derived on create if omitted; never rewrites existing invoice numbers |
| `low_stock_threshold_default` | `businesses.low_stock_threshold_default` | default `5`; integer ≥ 0 |
| `created_at`, `updated_at` | same | timestamps |

Internal/not exposed: `businesses.is_active` (always `1` in v1; **API-05**), `businesses.created_by`.
Not returned: `active_member_count` (no such field exists; do not add).

### 4.2 `BusinessMembership` (`GET /me/businesses`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `business_members.id` | — |
| `business_id` | `business_members.business_id` | — |
| `user_id` | `business_members.user_id` | always caller; active rows only |
| `role` | `business_members.role` | `owner/manager/staff/viewer` |
| `status` | `business_members.status` | `active` only in this endpoint |
| `is_default` | `business_members.is_default` (0/1 → boolean) | order: `is_default DESC, created_at ASC` |
| `created_at` | `business_members.created_at` | — |
| `business` (`BusinessSummary`) | `businesses.id`, `name`, `business_type`, `currency`, `logo_url` | joined on `business_id` |

### 4.3 `BusinessMember` (`GET/POST/PATCH /businesses/{id}/members…`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `business_members.id` | member/invitation id |
| `business_id` | `business_members.business_id` | resolved tenant, never from body |
| `user` (`UserSummary`: `id`, `full_name`, `email`) | `users.id`, `users.full_name`, `users.email` via `business_members.user_id` | **Only defined for active/suspended rows**. Invited rows have `user_id NULL`; mismatch → **API-01** |
| `role` | `business_members.role` | `owner` never invitable; PATCH excludes `owner` |
| `status` | `business_members.status` | `active | invited | suspended` |
| `created_at` | `business_members.created_at` | — |

Internal/not exposed in `BusinessMember`: `is_default`, `invited_email`, `invite_token_hash`,
`invite_expires_at`, `invited_by`, `accepted_at`, `updated_at`. The invitation columns store pending
invites; acceptance/resend/revoke/expiry endpoints do not exist (**API-02**).

Request payload mapping:

| Payload | Fields → DB | Rules |
| --- | --- | --- |
| `MemberInvitePayload` | `email` → `users.email` or `business_members.invited_email` (lower-case); `role` → `business_members.role` | existing user → active row; non-user → invited row with token hash/expiry. Response shape blocked by API-01 for invited rows |
| `MemberUpdatePayload` | `role` → `business_members.role` | `owner` rejected `422`; target owner → `409 INVALID_STATE`; last owner guard `409 LAST_OWNER` |
| `BusinessListParams` | `search` filters users name/email or invited email; `status` filters membership status; `page`/`page_size` are declared on the type but `GET /members` is **not paginated** | Frontend may send pagination params; ignore them (unknown/unsupported for that endpoint) or accept harmlessly |

`listMembers` returns `BusinessMember[]` (not `PagedResult`). `inviteMember` with a non-user email
cannot yet satisfy the declared `BusinessMember.user` type — see API-01.

---

## 5. Catalogue: categories and products

### 5.1 `Category` (`/businesses/{id}/categories`)

| Frontend/API field | DB source | Notes |
| --- | --- | --- |
| `id` | `categories.id` | UUID |
| `business_id` | `categories.business_id` | resolved tenant |
| `name` | `categories.name` | 1–80; case-insensitive unique per business (`ux_categories_name`) → `409 DUPLICATE_NAME` |
| `description` | `categories.description` | ≤ 400 or null |
| `product_count` | Derived: `COUNT(products)` for same `business_id`/`category_id` | Read-only, always present in list per contract; optional in TS |
| `created_at`, `updated_at` | same | timestamps |

`CategorySummary` (embedded as `Product.category`) = `categories.id`, `categories.name`.
Delete nulls `products.category_id` for the tenant in the same transaction, then deletes the category.

### 5.2 `Product` (`/businesses/{id}/products`)

| Frontend/API field | DB source | Notes |
| --- | --- | --- |
| `id` | `products.id` | server UUID |
| `business_id` | `products.business_id` | resolved tenant |
| `name` | `products.name` | 1–160, trim |
| `sku` | `products.sku` | 1–64, unique per business via `ux_products_sku` (`UPPER`) → `409 DUPLICATE_SKU` |
| `category_id` | `products.category_id` | nullable; must be category of same business (composite FK `fk_products_category`) |
| `purchase_price` | `products.purchase_price` | money ≥ 0; stock-value/COGS basis |
| `selling_price` | `products.selling_price` | money ≥ 0 |
| `current_stock` | `products.current_stock` | integer ≥ 0; accepted on create only; PATCH must reject with `422`; maintained by `stock_movements` |
| `low_stock_threshold` | `products.low_stock_threshold` | integer ≥ 0 |
| `description` | `products.description` | ≤ 1000 or null |
| `created_at`, `updated_at` | same | timestamps |
| `category` | Join `categories` → `CategorySummary` | single GET always includes; list includes only when `include=category` is passed; `null`/omitted when uncategorised or not requested |

Internal/not exposed: `products.is_active` (always `1` in v1; **API-04**), `products.created_by`.
Derived stock labels (`in_stock`/`low_stock`/`out_of_stock`) are **not** fields of `Product`; they are
used for filtering (`stock_status` list param) and appear on stock-level/low-stock alert objects.

`ProductPayload` → same writable columns. On create with `current_stock > 0`, an `opening`
`stock_movements` row is inserted in the same transaction. `ProductListParams.category_id` accepts a
UUID (the TS type says `UUID`, the contract also allows the literal `"uncategorized"` — accept both).

---

## 6. Sales and invoices

### 6.1 `Sale` (`GET /sales/{sale_id}`, `POST /sales`, `POST /sales/{sale_id}/refund`)

| Frontend/API field | DB source | Notes |
| --- | --- | --- |
| `id` | `sales.id` | server UUID |
| `business_id` | `sales.business_id` | resolved tenant |
| `invoice_number` | `sales.invoice_number` | generated from `document_sequences` + `businesses.invoice_prefix`; string e.g. `NT-202612-0042`; unique per business |
| `sale_date` | `sales.sale_date` | business-local `DATE`; not future; default today in business timezone |
| `customer_name` | `sales.customer_name` | nullable |
| `total_amount` | `sales.total_amount` | money string; `= SUM(sale_items.line_total)` enforced by sale service |
| `discount` | `sales.discount` | money string; `0 ≤ discount ≤ total_amount` |
| `net_amount` | `sales.net_amount` | money string; `= total_amount − discount` (`ck_sales_net_formula`) |
| `payment_method` | `sales.payment_method` | enum 5 values |
| `status` | `sales.status` | `completed | pending | refunded | cancelled` (cancelled reserved; no endpoint) |
| `notes` | `sales.notes` | nullable ≤ 1000 |
| `created_by` | `sales.created_by` | caller user id or null (FK `ON DELETE SET NULL`) |
| `created_at`, `updated_at` | same | timestamps |
| `sale_items` | `sale_items` child rows + snapshots | ordered deterministically; included on `Sale` GET/create/refund |

### 6.2 `SaleItem` (`sale_items`)

| Frontend field | DB column | Notes |
| --- | --- | --- |
| `id` | `sale_items.id` | server UUID |
| `sale_id` | `sale_items.sale_id` | parent; composite tenant FK |
| `product_id` | `sale_items.product_id` | product in same business; blocks product hard delete |
| `product_name` | `sale_items.product_name` | snapshot at sale time |
| `sku` | `sale_items.sku` | snapshot |
| `quantity` | `sale_items.quantity` | integer > 0 |
| `unit_price` | `sale_items.unit_price` | money; from payload override or product `selling_price` |
| `unit_cost` | `sale_items.unit_cost` | snapshot of `products.purchase_price`; never client-supplied |
| `line_total` | `sale_items.line_total` | `quantity × unit_price` (`ck_sitem_line_calc`) |

### 6.3 `SaleSummary` (`GET /sales`)

| Frontend field | DB source |
| --- | --- |
| `id`, `invoice_number`, `sale_date`, `customer_name`, `total_amount`, `discount`, `net_amount`, `payment_method`, `status` | same `sales` columns |
| `items_count` | Derived `COUNT(sale_items)` per sale (page-scoped aggregate; optional `Sale.created_at` not included by `SaleSummary`) |
| `created_at` | `sales.created_at` (included; TS optional) |

`SaleCreatePayload` mapping: `sale_date`→`sales.sale_date` (optional, default today); `customer_name`,
`notes`; `discount`; `payment_method`; `status` limited to `completed|pending`;
`items[].product_id` → `sale_items.product_id`, `quantity` → `sale_items.quantity`,
`unit_price` → `sale_items.unit_price` optional. Server fills everything else. `SaleListParams`
filters/sorts map to `ix_sales_list`, `ix_sales_status_date`, `ix_sales_payment_date`.

Refund updates `sales.status = 'refunded'` and inserts `return` movements; no new sale row, no
`refunded_at` column. Invoice endpoint is derived (no persisted PDF): `invoice_url`, `invoice_number`.

---

## 7. Expenses

### 7.1 `ExpenseCategory` (`/expense-categories`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id`, `business_id`, `name`, `description`, `created_at`, `updated_at` | `expense_categories.*` | `name` 1–80 case-insensitive unique (`ux_expcat_name`) → `409 DUPLICATE_NAME` |
| `expense_count` | Derived `COUNT(expenses)` same tenant/category | Read-only |
| `ExpenseCategorySummary` (`Expense.category`) | `expense_categories.id`, `name` | — |

Delete blocked with `409 CATEGORY_IN_USE` while referenced. `expense_categories` has no other
exposed columns.

### 7.2 `Expense` (`/expenses`)

| Frontend field | DB column | Notes |
| --- | --- | --- |
| `id` | `expenses.id` | server UUID |
| `business_id` | `expenses.business_id` | resolved tenant |
| `category_id` | `expenses.category_id` | NOT NULL; composite FK to `expense_categories(id, business_id)` |
| `description` | `expenses.description` | 1–300 |
| `amount` | `expenses.amount` | money string > 0 |
| `expense_date` | `expenses.expense_date` | business-local `DATE`; not future |
| `payment_method` | `expenses.payment_method` | enum |
| `reference` | `expenses.reference` | ≤ 100 or null |
| `created_at`, `updated_at` | same | timestamps |
| `category` | Join `expense_categories` (`ExpenseCategorySummary`) | nullable in TS; included by API |

Internal/not exposed: `expenses.created_by` (set from caller on create; `ON DELETE SET NULL`).
`ExpenseListParams` and `ExpensePayload` map directly. `ExpenseSummary` is fully derived:

| Summary field | Derived from |
| --- | --- |
| `range.from`, `range.to` | resolved inclusive calendar dates (defaults current month in business timezone) |
| `total_amount` | `SUM(expenses.amount)` in range |
| `transaction_count` | `COUNT(expenses)` in range |
| `by_category[]` | `GROUP BY expense_categories.id/name` joined on tenant, ordered by amount descending; `share_percent` = amount/total × 100 |
| `monthly[]` | `GROUP BY` month of `expense_date` for up to 12 months ending with month of `date_to` |

---

## 8. Inventory

### 8.1 `StockMovement` (`GET /inventory/movements`, `POST /inventory/movements`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `stock_movements.id` | server UUID |
| `business_id` | `stock_movements.business_id` | resolved tenant |
| `product_id` | `stock_movements.product_id` | composite FK to `products(id, business_id)` |
| `movement_type` | `stock_movements.movement_type` | `in/out/adjustment/sale/return/opening` |
| `quantity` | `stock_movements.quantity` | positive for all but `adjustment` (signed non-zero) |
| `unit_cost` | `stock_movements.unit_cost` | nullable money ≥ 0 |
| `reference_type` | `stock_movements.reference_type` | `sale | return | import | manual | null` per `ck_stkmov_ref` |
| `reference_id` | `stock_movements.reference_id` | sale id for `sale`/`return`; `import_jobs.id` for `import`; null for `manual`/empty |
| `note` | `stock_movements.note` | ≤ 400; required for `adjustment` |
| `occurred_at` | `stock_movements.occurred_at` | not future; default now |
| `created_by` | `stock_movements.created_by` | caller; nullable (system/import) |
| `created_at` | `stock_movements.created_at` | — |
| `product` | Join `products` → `{id, name, sku}` | embedded on list per contract; also return on create |

`StockMovementCreatePayload`: `product_id`, `movement_type` (`in|out|adjustment` only), `quantity`,
`unit_cost?`, `note?`, `occurred_at?` map to the same columns. Server sets
`reference_type = 'manual'`, `reference_id = NULL` for API-created manual movements; opening stock
from product create uses `reference_type = NULL`; import-created opening stock uses
`reference_type = 'import'`, `reference_id = job.id`. The TS union already allows all these values.

### 8.2 `InventorySummary` and `StockLevelRow` (derived)

| Frontend field | Derived from |
| --- | --- |
| `InventorySummary.total_products` | `COUNT(products)` where `business_id = :b AND is_active = 1` |
| `InventorySummary.in_stock` / `low_stock` / `out_of_stock` | Active products grouped by `v_product_stock_status.stock_status` |
| `InventorySummary.stock_value` | `SUM(current_stock * purchase_price)` active products, 2-dp string |
| `InventorySummary.low_stock_products` | `LowStockAlert[]`: active products with `status` low/out, out-of-stock first then lowest stock, cap 50 |
| `LowStockAlert.*` | `products.id` → `product_id`, `name`, `sku`, `current_stock`, `low_stock_threshold`, derived `status` |
| `StockLevelRow.product_id`, `name`, `sku`, `current_stock`, `low_stock_threshold` | `products.*` |
| `StockLevelRow.category_name` | `categories.name` (same tenant join; `null` if uncategorised) |
| `StockLevelRow.status` | `v_product_stock_status.stock_status` |
| `StockLevelRow.stock_value` | `current_stock * purchase_price` 2-dp string |

`StockLevelListParams`: `search`, `status`, `category_id`, `sort` — all against active products.
`listStock` is paged; `listMovements` is paged; `summary` is not.

---

## 9. Imports

### 9.1 `ImportJob` (`POST /imports`, `GET /imports`, `GET /imports/{id}`)

| Frontend/API field | DB source | Notes |
| --- | --- | --- |
| `id` | `import_jobs.id` | server UUID |
| `business_id` | `import_jobs.business_id` | resolved tenant |
| `entity_type` | `import_jobs.entity_type` | `products | sales | expenses` |
| `file_name` | `import_jobs.file_name` | display only |
| `file_type` | `import_jobs.file_type` | `csv | xlsx | xls` |
| `file_size_bytes` | `import_jobs.file_size_bytes` | integer > 0; ≤ 10 MB enforced |
| `status` | `import_jobs.status` | `uploaded | mapping_required | validated | completed | failed` |
| `total_rows` | `import_jobs.total_rows` | — |
| `valid_rows` | `import_jobs.valid_rows` | — |
| `error_rows` | `import_jobs.error_rows` | — |
| `duplicate_rows` | `import_jobs.duplicate_rows` | — |
| `imported_rows` | `import_jobs.imported_rows` | — |
| `created_at` | `import_jobs.created_at` | — |
| `completed_at` | `import_jobs.completed_at` | nullable until completion |

DB columns **not** in `ImportJob` JSON: `storage_key` (private secret-like key, never returned),
`column_mapping`, `validation_result` (served via validate/commit responses), `duplicate_strategy`,
`skipped_rows`, `failed_rows`, `error_message`, `created_by`. The frontend `ImportJob` type lacks
`skipped_rows`/`failed_rows`; they are returned in `ImportResult` (see OQ-06).

### 9.2 Preview, validation and result objects

| Frontend object | Source |
| --- | --- |
| `ImportPreview { job_id, entity_type, columns, sample_rows, total_rows }` | Derived by reading the stored file: header row → `columns`; first ≤ 10 data rows as objects keyed by header → `sample_rows`; row count → `total_rows`; `entity_type` from job. Not persisted separately |
| `ImportColumnMapping` | System field → uploaded header (or null); stored as JSON in `import_jobs.column_mapping` |
| `ImportCommitPayload` | `mapping` → `import_jobs.column_mapping`; `duplicate_strategy` → `import_jobs.duplicate_strategy` |
| `ImportValidationResult.job_id` | `import_jobs.id` (not inside stored JSON; added in response) |
| `ImportValidationResult.status` | `import_jobs.status` (`validated` or `failed`) |
| `ImportValidationResult.summary` | Stored in `validation_result` JSON; also counts columns on job (`total_rows`, `valid_rows`, `error_rows`, `duplicate_rows`) |
| `ImportValidationResult.issues[]` | Stored in `validation_result` JSON (`row_number`, `field`, `code`, `message`, `value?`) |
| `ImportValidationResult.duplicates[]` | Stored in `validation_result` JSON (`row_number`, `key`, `field`, `existing_record_id`, `reason`) |
| `ImportValidationResult.rows[]` | Stored in `validation_result` JSON (`row_number`, `data`, `status`, `errors`); includes all error/duplicate rows and up to 200 valid rows |
| `ImportResult` (`job_id`, `status`, `imported_rows`, `skipped_rows`, `failed_rows`, `completed_at`, `errors?`) | `import_jobs.id`, `status`, `imported_rows`, `skipped_rows`, `failed_rows`, `completed_at`; `errors` derived from final validation JSON on failure |

Target write mappings on commit: product rows → `products` (+ `categories` by name; `opening`
movement in `stock_movements` with `reference_type='import'`, `reference_id=job.id`), expense rows →
`expenses` (+ `expense_categories` by name), sale rows → `sales`/`sale_items` +
`document_sequences` + `stock_movements` (`sale`) + notifications, exactly like API creates. There is
**no** `import_job_id` column on `products`, `sales` or `expenses`; import traceability for stock is
via `stock_movements.reference_type/reference_id`, and raw job evidence via
`import_jobs.validation_result`.

---

## 10. Dashboard, reports and exports (fully derived, no tables)

### 10.1 `DashboardOverview` (`GET /dashboard/overview`)

| Dashboard field | Source / formula |
| --- | --- |
| `business_id` | resolved business id |
| `range.preset/from/to/label` | request + resolved business-local range |
| `currency` | `businesses.currency` |
| `generated_at` | server now UTC |
| `kpis.total_revenue` | `SUM(sales.net_amount)` where `status='completed'` and `sale_date` in range; previous equal window for change/trend |
| `kpis.net_profit` | revenue − COGS − expenses (COGS = `SUM(sale_items.quantity * sale_items.unit_cost)` joined to completed sales in range) |
| `kpis.total_expenses` | `SUM(expenses.amount)` where `expense_date` in range |
| `kpis.total_orders` | `COUNT(sales)` completed in range (value serialized as string) |
| `kpis.products_in_stock` | active products with `current_stock > 0`; historical comparison needs ledger reconstruction or a defined rule → OQ-11 |
| `sales_trends.daily/weekly/monthly` | completed sales grouped by day (14 points ending today), 7-day buckets (8 ending today), calendar months (6 ending current month), business-local dates |
| `period_comparison[]` | completed-sale revenue and expense sums per bucket; `profit = revenue − expenses` (excludes COGS) |
| `top_products[]` | `sale_items` of completed sales in range grouped by product snapshot (`product_id`, `name`, `sku`), units/revenue/share; cap per contract/mocks (OQ-10) |
| `category_sales[]` | same items grouped by `products.category_id`/`categories.name` (current category mapping; uncategorised label OQ-10) |
| `inventory_status` | active products from `v_product_stock_status` thresholds (current snapshot, not historical) |
| `low_stock_alerts[]` | active low/out products as `LowStockAlert` |
| `recent_transactions[]` | up to 8 most recent sales in range (or overall if none), newest first; `items_count` from `sale_items` |
| `insights[]`, `insights_source` | **not stored**; deterministic backend rules pipeline over the above values; `insights_source = "ai"` from real backend, never `"demo"` |

### 10.2 Reports (`/reports/*` and `/reports/{report_type}/export`)

All reports are computed on demand from `sales`, `sale_items`, `expenses`, `products`, `categories`,
`expense_categories`, `businesses`. No report table, cache table or export registry exists.

| Report | Primary source tables | Required keys (see `API_CONTRACT.md §10.2`) |
| --- | --- | --- |
| `sales` | `sales` (+ `sale_items` count) | summary `total_revenue`, `total_orders`, `average_order_value`, `total_discount`, `change_percent`; table `sale_date, invoice_number, customer_name, items_count, total_amount, discount, net_amount, payment_method, status`; totals; chart `Revenue` |
| `profit_loss` | `sales`, `sale_items`, `expenses` | summary `revenue, cogs, gross_profit, expenses, net_profit, net_margin`; table per period same columns; chart `Revenue`, `Expenses`, `Net Profit` |
| `expenses` | `expenses`, `expense_categories` | summary `total_expenses, transaction_count, largest_category, average_expense`; table `expense_date, category, description, payment_method, reference, amount`; chart `Expenses` |
| `product_performance` | `sale_items`, `products`, `categories` | summary `products_sold, units_sold, top_product, top_product_revenue`; table `product_name, sku, category, units_sold, revenue, cogs, gross_profit, share_percent`; chart top 10 `Revenue` |
| `inventory` | `products`, `categories`, `v_product_stock_status` | snapshot (ignores dates; `range` echoes today); summary `total_products, stock_value, in_stock, low_stock, out_of_stock`; table `product_name, sku, category, current_stock, low_stock_threshold, status, stock_value`; chart `Products` |
| `monthly_comparison` | `sales`, `sale_items`, `expenses` | `months` (1–24 default 6) calendar months ending current month; summary `months, best_month, best_month_revenue, total_revenue, total_net_profit`; table `month, revenue, cogs, gross_profit, expenses, net_profit, orders, net_margin`; chart `Revenue`, `Expenses`, `Net Profit` |

`ReportParams` → service query params (`preset`, `date_from`, `date_to`, `group_by`); `range` in the
document echoes resolved dates and group_by. `change_percent` compares with the immediately preceding
equal window. `ExportResult`: `report_type`, `format`, `file_name`, `download_url`, `expires_at` — all
derived; no table stores exports (see OQ-07).

---

## 11. Assistant

### 11.1 `AssistantConversation` (`assistant_conversations`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `assistant_conversations.id` | server UUID |
| `business_id` | `assistant_conversations.business_id` | resolved tenant |
| `title` | `assistant_conversations.title` | ≤ 160; derived from first message (~60 chars) or service default |
| `language` | `assistant_conversations.language` | `en | bn` |
| `created_at`, `updated_at` | same | `updated_at` bumps when a message is appended |
| `last_message_preview` | Derived from latest `assistant_messages.content` (first ~120 chars) | Not stored; include if contract/UI expects; list ordering is `updated_at DESC` |

`user_id` is stored on `assistant_conversations` (FK to membership) but **not** part of the frontend
`AssistantConversation` interface; it is always the caller and used as a privacy filter. Do not add
extra keys unless the contract is updated.

### 11.2 `AssistantMessage` (`assistant_messages`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `assistant_messages.id` | server UUID |
| `conversation_id` | `assistant_messages.conversation_id` | parent |
| `role` | `assistant_messages.role` | `user | assistant | system` (only user/assistant created by v1 flows) |
| `content` | `assistant_messages.content` | CLOB text |
| `language` | `assistant_messages.language` | `en | bn` |
| `status` | `assistant_messages.status` | `complete | pending | failed`; failed user message on provider error (503) |
| `created_at` | `assistant_messages.created_at` | ordering with `id` tie-break |
| `metadata.provider` | `assistant_messages.provider` | nullable; internal → exposed inside metadata when present |
| `metadata.model` | `assistant_messages.model` | nullable |
| `metadata.source` | `assistant_messages.source` | `llm | rules` (DB also allows `demo` as a CHECK value, but the real API **never** returns `demo`) |
| `metadata.intent` | `assistant_messages.intent` | nullable |
| `metadata.data_as_of` | `assistant_messages.data_as_of` | timestamp; included for assistant replies |

`business_id` exists in `assistant_messages` (composite FK) but is **not** in `AssistantMessage` JSON.
`suggested_follow_ups` on `AssistantReply` is ephemeral, generated per reply, **not persisted**.
`SendAssistantMessagePayload` maps `conversation_id` (null → create new), `message` → user message
`content`, `language`. `AssistantConversationDetail.messages` = ordered `AssistantMessage[]`.

---

## 12. Notifications

### 12.1 `Notification` (`GET /notifications`, `POST /notifications/{id}/read`)

| Frontend field | DB source | Notes |
| --- | --- | --- |
| `id` | `notifications.id` | — |
| `business_id` | `notifications.business_id` | resolved tenant |
| `user_id` | `notifications.user_id` | recipient id, or `null` for broadcast |
| `type` | `notifications.type` | `low_stock | out_of_stock | import_completed | report_ready | assistant | system` (only low/out generated in v1; OQ-05) |
| `title` | `notifications.title` | ≤ 160 |
| `message` | `notifications.message` | ≤ 1000 |
| `link` | `notifications.link` | internal route; nullable |
| `is_read` | Derived: receipt exists and `notification_receipts.read_at IS NOT NULL` | Receipt keyed `(notification_id, business_id, user_id = caller)` |
| `read_at` | `notification_receipts.read_at` | `null` if no receipt/unread |
| `created_at` | `notifications.created_at` | ordering newest first |

Internal/not exposed: `notifications.dedupe_key` (throttle key; `{type}:{product_id}:{YYYY-MM-DD}`
business-local per API-07 recommendation), `notification_receipts.dismissed_at`, `created_at`,
`updated_at`. Dismissed rows (receipt `dismissed_at IS NOT NULL`) are hidden from list and badge.

| Endpoint | DB effect |
| --- | --- |
| `GET /notifications` | Select visible rows `business_id = :b AND (user_id = :caller OR user_id IS NULL)`, left-join caller receipt on PK, exclude dismissed, apply `is_read`/`type`, order `created_at DESC`; paginated |
| `GET /notifications/badge` | `unread_count` = visible, non-dismissed, unread count; `latest` = 5 most recent visible non-dismissed (read or unread) newest first; `NotificationBadge` is derived, not stored |
| `POST /notifications/{id}/read` | Upsert receipt for caller with `read_at = NVL(existing, now)`; return `Notification`. Idempotent |
| `POST /notifications/read-all` | Upsert receipts for all visible, non-dismissed unread rows; `{updated_count}` counts unread→read changes |
| `DELETE /notifications/{id}` | Targeted to caller → delete `notifications` row (receipts cascade). Broadcast → upsert caller receipt `dismissed_at = now`, `read_at = NVL(read_at, now)`; row remains for others |

---

## 13. Audit and other internal tables

| Table | API exposure | Notes |
| --- | --- | --- |
| `audit_logs` | **None in v1** | Append-only audit trail for sensitive actions; coverage, retention and read API are **PENDING DECISION DB-02**. No frontend type/service exists. Not to be exposed until approved |
| `document_sequences` | None | Internal invoice counter; appears only through `sales.invoice_number` |
| `v_product_stock_status` | None directly | View powering derived stock status/value in product filters, inventory summary/list, dashboard/reports, notifications |

Billing tables (`plans`, `subscriptions`, `billing_invoices`) are **not created** and have no API
surface or frontend types (**PENDING DECISION DB-01**). The public pricing page is static marketing
content.

---

## 14. PENDING DECISIONS affecting frontend/API compatibility

These are the known unresolved items. They are documented, not silently resolved; the backend must
not invent a response shape or endpoint for them without approval.

| ID | Issue | Frontend / contract mismatch | Schema readiness | What must be decided |
| --- | --- | --- | --- | --- |
| **API-01** | Invited `BusinessMember.user` shape | `BusinessMember.user` is a non-null `UserSummary {id, full_name, email}`; `POST /businesses/{id}/members` returns `201 BusinessMember` with `status="invited"` for an email without a user, but an invited row has `user_id NULL` and no name/id exists | `business_members` stores `invited_email`, nullable `user_id`, token hash, expiry; supports either resolution | Define the invited-member JSON (e.g. nullable `user` + `invited_email`), or change the invite response, then update `API_CONTRACT.md`, TS types, mocks and frontend rendering. Backend must not create a placeholder user |
| **API-02** | Invitation acceptance / resend / revoke / TTL / email delivery | No accept/resend/revoke/expire endpoints in `API_CONTRACT.md`; M1 mentions invitations; email delivery is out of M0 scope; no frontend accept-invite screen | Invite token hash/expiry columns exist; uniqueness constraints `ux_bm_invite_hash`, `ux_bm_pending_email`; acceptance transaction documented | Define endpoint paths/contract, token TTL (proposed 7 days), email sender/domain, resend/revoke semantics, accept flow for existing vs new users |
| **API-03** | Suspend / reactivate membership | `MembershipStatus` includes `suspended` and `GET /members?status=suspended` filters it, but no endpoint can set or clear it; `MemberUpdatePayload` has only `role` | `business_members.status` and `ck_bm_invited_state` support `suspended` with `user_id NOT NULL` and cleared invite fields; last-owner rules ready | Add an Owner-only action (route/payload) or remove `suspended` from the v1 API surface |
| **API-04** | Product deactivate / reactivate | `PRODUCT_IN_USE` on delete implies deactivation, but `Product`/`ProductPayload` have no `is_active` field and no endpoint exposes it; frontend `Product` type and forms have none | `products.is_active` exists (default 1), indexes include `is_active`; queries are specified to hide inactive from active lists/stock/new sales | Decide whether delete becomes deactivate, add explicit endpoints/field (and update types/UI), or keep hard delete + `409 PRODUCT_IN_USE` only |
| **API-05** | Business deactivate / delete / ownership transfer | Settings UI has business settings but no endpoints for deactivation, deletion or owner transfer; `Business` has no `is_active`; `/me/businesses` only active memberships | `businesses.is_active` exists; controlled purge order documented in `RELATIONSHIP_CONSTRAINTS.md §6`; schema has no `ON DELETE CASCADE` from `businesses` | Define flows/permissions for deactivate, permanent delete (uses purge order) and ownership transfer; whether an inactive business is hidden (recommended 404 for tenant routes) |
| **API-06** | Password reset completion and email verification | Only `POST /auth/forgot-password` exists; frontend has no reset-password page; no verify-email endpoints; `users.email_verified_at` unused | `password_reset_tokens` (hash, expiry, used_at) exists; `users.email_verified_at` exists | Define request→email→confirm endpoint contracts, token TTL (proposed 1 hour), email delivery and frontend screens |
| **API-07** | Low-stock notification throttle day boundary | Contract says at most one low-stock/out-of-stock notification per product per day per type; business day boundary is implicit | `notifications.dedupe_key` + `ux_notif_dedupe (business_id, user_id, dedupe_key)` support per-recipient throttle; `businesses.timezone` available | Confirm business-local calendar day (recommended: `dedupe_key = '{type}:{product_id}:{YYYY-MM-DD}'`) vs UTC day; lock in tests |
| **DB-01** | Billing / subscription tables | Public pricing page is static; no billing types/services/endpoints | **No tables created** (`plans`, `subscriptions`, `billing_invoices` deferred) | Product approval of plan/limit/cycle/payment-provider/invoice rules before any schema or API work |
| **DB-02** | Audit coverage, retention and admin read surface | No audit API/types in frontend | `audit_logs` table + indexes exist; append-only | Decide which actions are audited, retention period (e.g. 24 months), admin-only read API and UI (if any) |

---

## 15. Other open contract questions and non-blocking gaps

These are smaller mismatches/ambiguities discovered while mapping. None blocks starting the backend
where the contract is explicit; each needs a documented answer before the related screen is called
"done". They are deliberately not assigned API IDs to avoid colliding with the tracked decisions above.

| # | Area | Gap / ambiguity | Impact / suggestion |
| --- | --- | --- | --- |
| OQ-01 | Members list | Ordering of `GET /members` is unspecified | Define one (e.g. owner first, then `created_at ASC`); frontend should not depend on DB order until fixed |
| OQ-02 | Default business | There is no endpoint to change `is_default`; behaviour when the default membership is removed/suspended is unspecified | Schema guarantees ≤1 default per user; define whether the oldest remaining active membership is promoted automatically or default ordering simply falls back |
| OQ-03 | Members mutation scope | `PATCH /members/{id}` for an invited/suspended row and `DELETE /members/{id}` on an invited row (revoke invite?) are not specified; removing an owner row is `409 INVALID_STATE` per contract, while "last owner" wording suggests `LAST_OWNER` | Confirm whether deleting an invited row is the invite-revocation path (relates to API-02) and which error applies to removing the sole owner (`INVALID_STATE` vs `LAST_OWNER`) |
| OQ-04 | Import commit partial failure | If a validated row still fails at commit (e.g. an imported completed sale lacks stock because it changed since validate), the contract does not say whether the whole commit aborts or the row counts in `failed_rows` | Define policy; recommendation: `duplicate_strategy='fail'` aborts with `409 CONFLICT`; otherwise deterministic row-level failure counting with full audit in validation JSON, or full abort — pick one and test it |
| OQ-05 | Notification types | `import_completed`, `report_ready`, `assistant`, `system` are allowed enum values/types but no v1 trigger is described | Do not emit them until triggers are defined; only `low_stock`/`out_of_stock` are specified |
| OQ-06 | ImportJob fields | DB has `skipped_rows`, `failed_rows`, `error_message`; frontend `ImportJob` only shows `imported_rows` (and `ImportResult` carries skipped/failed) | Do not add keys to `ImportJob` JSON without contract + type update; history shows fewer counters than `ImportResult` |
| OQ-07 | Export artefact lifecycle | `ExportResult.download_url`/`expires_at` imply a downloadable artefact; no export table/registry is planned; `file_name`/URL format not fully specified | Recommended: signed URL to an on-demand regeneration endpoint (no storage); if temp storage is used, define private key handling and expiry cleanup |
| OQ-08 | Invoice URL | `GET /sales/{id}/invoice` returns a signed URL + expiry, no PDF persistence; expiry is "proposed 15 minutes" | Confirm expiry and signing mechanism; PDF is always generated from current sale snapshot rows (which are immutable) |
| OQ-09 | `Product.category` on create/update | Contract says single GET includes category; list only with `include=category`; create/update response inclusion is not stated | Return the same serializer as single GET for create/update (includes `category`); frontend type marks it optional so this is compatible |
| OQ-10 | Dashboard details | Cap/count for `top_products`, label/value for uncategorised category sales, exact `insights[]` catalog and stable ids, `range.label` formats, and `sales_trends` label formats are not normalized in the contract | Align fixtures/formats with the existing frontend charts/mocks; labels are display-ready strings so any clear format works, but snapshot tests need agreed strings |
| OQ-11 | `products_in_stock` change/trend | KPI includes `change_percent`/`trend` vs previous period, but the schema stores only current stock plus the movement ledger; historical stock must be reconstructed from `stock_movements` or the KPI defined as flat/current | Decide whether to reconstruct stock as of the previous window end from the ledger (possible: current + reverse movements) or return `0`/`flat` with an explanatory hint |
| OQ-12 | Expense summary ordering | `monthly` series ordering (chronological vs reverse) and `by_category` when total is zero (share_percent undefined) are not specified | Pick chronological months and `share_percent = 0` for zero total; document in backend README/open contract note |
| OQ-13 | `current_stock` on PATCH | `ProductService.update(payload: Partial<ProductPayload>)` type technically permits `current_stock`; contract rejects it with `422` on PATCH | Backend must reject; frontend edit form must never send `current_stock` (verify integration) |
| OQ-14 | Update validation parity | `BusinessUpdatePayload.name` lower bound / trim rules and product PATCH optional-field length rules are implied from create rules | Apply the same validators as create; clarify in contract if a relaxed rule is intended |
| OQ-15 | Proposed lifetimes/limits | Access token 15 min, refresh 30 days, invoice/export URLs 15 min, password reset ~1 hour, invite TTL 7 days, login throttle 5/15 min, import file retention 30 days are stated as "proposed" | Confirm each before production; put values in environment/settings where appropriate and record them |
| OQ-16 | Public contact form | `/contact` page exists in the public Next.js site; no backend endpoint/table | Expected static/demo or third-party form action; do not add a table without a product decision. Pricing/about/features/privacy/terms are static |
| OQ-17 | Cancelled sales | `cancelled` is an allowed `sales.status` and TS union value, but no endpoint transitions a sale to cancelled (refund is the only state change) | Leave as reserved; do not create an undocumented endpoint |
| OQ-18 | Refresh/logout thumbprints | Refresh-token row has no device/IP/user-agent columns (not needed for v1 UI) | Do not add columns; client/device session listing is not in contract |
| OQ-19 | Upload endpoints | No logo/avatar binary upload endpoints exist; only URL string fields (`logo_url`, `avatar_url`) in PATCH payloads | Frontend must provide a URL or use a future upload decision; validate host/scheme in service |

---

## 16. Frontend compatibility verification summary

Checked against `frontend/src/types/*.ts` and `frontend/src/services/api/*.api.ts`:

| Frontend type/service | Compatible with schema/API? | Notes |
| --- | --- | --- |
| `auth.ts` (`User`, `UserSummary`, `AuthTokens`, `AuthSession`, `MessageResponse`, `Permission`, payloads) | ✅ except documented gaps | All fields map; invites shape issue is in `business.ts` (API-01) |
| `business.ts` (`Business`, `BusinessSummary`, `BusinessMembership`) | ✅ | `is_active`/`created_by` internal only |
| `business.ts` (`BusinessMember`) | ⚠️ invited rows | API-01; active/suspended rows map cleanly |
| `catalog.ts` (`Category`, `CategorySummary`, `Product`, payloads, params) | ✅ | `product_count`/`category` derived; `is_active` internal (API-04) |
| `sales.ts` (`Sale`, `SaleItem`, `SaleSummary`, payloads, params) | ✅ | `items_count` derived; `cancelled` reserved |
| `expenses.ts` (`Expense`, `ExpenseCategory`, `ExpenseSummary`, payloads) | ✅ | Monthly ordering OQ-12; `created_by` internal |
| `inventory.ts` (`StockMovement`, `InventorySummary`, `StockLevelRow`, `LowStockAlert`, payloads) | ✅ | Derived status/value from view; reference types align with `ck_stkmov_ref` |
| `imports.ts` (`ImportJob`, `ImportPreview`, `ImportValidationResult`, `ImportResult`, payloads) | ✅ with gaps | OQ-04, OQ-06; `ImportJob` omits skipped/failed counters |
| `analytics.ts` (`DashboardOverview`, `ReportDocument`, `ExportResult`, types) | ✅ structure | OQ-07, OQ-10, OQ-11 for exact semantics/labels |
| `assistant.ts` (`AssistantConversation`, `AssistantMessage`, `AssistantReply`, payloads) | ✅ | `suggested_follow_ups` ephemeral; metadata flattened in DB |
| `notifications.ts` (`Notification`, `NotificationBadge`, params) | ✅ | Per-user `notification_receipts`; broadcast `user_id: null` |
| `services/api` paths/query params | ✅ | Match `API_CONTRACT.md` endpoint list; `listMembers` sends `BusinessListParams` pagination params that are ignored (not paginated) |
| No frontend types/services | — | `audit_logs` (DB-02), billing (DB-01), public pages, contact form (OQ-16) |

**Conclusion.** The TypeScript types and the final schema are aligned for all v1 modules except the
tracked pending decisions above. The only type-level incompatibility that affects an existing
documented flow is **API-01** (invited `BusinessMember.user`), followed by the missing endpoints in
**API-02/03/04/05/06**. The backend can implement all other flows without changing frontend source,
provided the response keys stay exactly as mapped here.
