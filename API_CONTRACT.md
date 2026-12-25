# BizMind AI — API Contract (v1, planned)

| | |
| --- | --- |
| **Status** | Planned contract for the Django REST backend. The frontend already calls exactly these paths through `frontend/src/services/api/*`; nothing here is live yet |
| **Base URL** | `{NEXT_PUBLIC_API_BASE_URL}` — default `/api/v1` (e.g. `http://localhost:8000/api/v1`) |
| **Last updated** | 2026-12-26 |
| **Companion documents** | [`DATA_MODELS.md`](./DATA_MODELS.md) · [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md) · [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) |

Frontend service method ↔ endpoint mapping is summarised in §12. Every field name, enum value and query
parameter below matches the TypeScript definitions in `frontend/src/types/*.ts`.

---

## 1. Conventions

| Topic | Rule |
| --- | --- |
| **Protocol** | HTTPS only in production. JSON request and response bodies (`Content-Type: application/json`) except multipart uploads |
| **Versioning** | Path version `/api/v1`. Additive changes (new optional fields, new endpoints) do not bump the version; breaking changes go to `/api/v2` |
| **Naming** | `snake_case` for every JSON key and query parameter |
| **IDs** | UUID strings (`"b0000000-0000-4000-8000-000000000001"`). Invalid UUIDs in a path → `404 NOT_FOUND` |
| **Calendar dates** | `YYYY-MM-DD` (e.g. `"2026-12-26"`). Date filters are **inclusive** on both ends |
| **Timestamps** | ISO-8601 UTC with `Z` (e.g. `"2026-12-26T09:15:00Z"`) |
| **Money** | Decimal strings with 2 decimals (`"1250.50"`). Never JSON floats. Requests may send `"1250.5"` or `"1250.50"`; responses always use 2 decimals |
| **Quantities** | Integers in JSON numbers |
| **Booleans** | JSON `true` / `false` |
| **Null vs omitted** | Optional fields that are not set are returned as `null` when the model allows `null`; PATCH treats an omitted key as "leave unchanged" and an explicit `null` as "clear" where the field is nullable |
| **Authentication** | `Authorization: Bearer <access_token>` on every endpoint except `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/forgot-password` |
| **Tenant context** | Tenant endpoints are always nested under `/businesses/{business_id}`. The server authorises from the caller's **membership**, never from the URL alone |
| **Request tracing** | Responses include `meta.request_id`; clients may send `X-Request-ID` |
| **Caching** | API responses are private and must not be cached (`Cache-Control: no-store`) |
| **Extra fields** | Clients ignore unknown response fields; servers reject unknown request fields with `422 VALIDATION_ERROR` |

---

## 2. Authentication and session model

- Short-lived **access token** (JWT, proposed lifetime 15 minutes; `tokens.expires_in` tells the client
  exactly how long) and a long-lived **refresh token** (proposed 30 days, rotated on every refresh).
- `Authorization: Bearer <access_token>` authenticates requests. The token identifies the **user**,
  not the business. Claims: `sub` (user id), `exp`, `iat`, `jti`, `type: "access"`.
- `POST /auth/refresh` exchanges a valid refresh token for a new `AuthTokens` pair and revokes the used
  refresh token. Reuse of a revoked refresh token revokes the whole token family.
- `POST /auth/logout` revokes the refresh-token family bound to the caller's current access token.
- Roles are resolved per request from `business_members` (`status = 'active'`). Role changes take
  effect on the next request; there is no tenant data in the access token.
- The frontend injects a token provider with `setAuthTokenProvider(() => string | null)`; UI
  components never read or store tokens.

Proposed limits: 5 failed logins per email + IP per 15 minutes → `429 RATE_LIMITED`.

---

## 3. Response envelopes

### 3.1 Success (single resource)

```json
{
  "success": true,
  "data": { "id": "…", "…": "…" },
  "meta": { "request_id": "req_01JHF6…" }
}
```

`201 Created` is returned for resource creation with the created resource in `data`. `204 No Content` is
returned for DELETE operations and other void operations (no body).

### 3.2 Success (paginated list)

```json
{
  "success": true,
  "data": [ { "id": "…" } ],
  "meta": {
    "pagination": { "page": 1, "page_size": 20, "total_items": 137, "total_pages": 7 },
    "request_id": "req_01JHF6…"
  }
}
```

The frontend unwraps this into `PagedResult<T> = { items, pagination }`. Non-paginated collections
(`BusinessMembership[]`, `Category[]`, `BusinessMember[]`, `ExpenseCategory[]`) return a plain array in
`data` without `meta.pagination`.

### 3.3 Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the highlighted fields.",
    "details": [
      { "field": "items.0.quantity", "code": "min_value", "message": "Quantity must be at least 1." }
    ]
  },
  "meta": { "request_id": "req_01JHF6…" }
}
```

- `error.code` is a stable, machine-readable string (table below).
- `error.message` is safe to show to end users.
- `error.details[]` is optional; entries carry `field` (dot/bracket path in the request body),
  `code`, and `message`. The frontend maps `field` entries straight onto React Hook Form errors
  (`toFieldErrors`).

### 3.4 HTTP status usage

| Status | When |
| --- | --- |
| `200 OK` | Successful GET, PATCH, POST action (refresh, logout, refund, mark read, validate, send message…) |
| `201 Created` | Resource created: register, create business, member invite, product, category, sale, expense, expense category, stock movement, import upload, assistant message |
| `204 No Content` | Successful DELETE, member removal |
| `400 Bad Request` | Malformed JSON, invalid query parameter type |
| `401 Unauthorized` | Missing, malformed, expired or revoked token; invalid credentials |
| `403 Forbidden` | Authenticated, active member, but role lacks the required permission; disabled account |
| `404 Not Found` | Resource does not exist **or** the caller has no active membership in `business_id` |
| `405 Method Not Allowed` | Unsupported method on an existing path |
| `409 Conflict` | Uniqueness or state conflicts (duplicate SKU/name/email, insufficient stock, refunding a non-completed sale, committing an unvalidated import) |
| `413 Payload Too Large` | Import file exceeds the size limit |
| `415 Unsupported Media Type` | Import file is not CSV/XLSX/XLS |
| `422 Unprocessable Entity` | Semantic validation failure; detail entries locate each problem |
| `429 Too Many Requests` | Rate limit exceeded (`Retry-After` header in seconds) |
| `500 Internal Server Error` | Unhandled server error |
| `503 Service Unavailable` | Dependency unavailable (e.g. AI provider, storage) |

### 3.5 Error codes

| Code | HTTP | Meaning |
| --- | --- | --- |
| `VALIDATION_ERROR` | 422 | One or more fields failed validation; see `details` |
| `BAD_REQUEST` | 400 | Malformed request |
| `UNAUTHENTICATED` | 401 | Missing or invalid access token |
| `TOKEN_EXPIRED` | 401 | Access token expired — call `/auth/refresh` and retry once |
| `INVALID_TOKEN` | 401 | Refresh token invalid, expired or revoked |
| `INVALID_CREDENTIALS` | 401 | Login email/password wrong (same message for both) |
| `ACCOUNT_DISABLED` | 403 | User account is inactive |
| `INVALID_CURRENT_PASSWORD` | 422 | `current_password` does not match |
| `FORBIDDEN` | 403 | Role lacks permission for this action |
| `NOT_FOUND` | 404 | Resource missing, soft-inactive, or not visible to the caller |
| `CONFLICT` | 409 | Generic conflict |
| `EMAIL_ALREADY_EXISTS` | 409 | Registration or invite with an existing email (`details[].field = "email"`) |
| `ALREADY_MEMBER` | 409 | Invited user is already a member of this business |
| `DUPLICATE_NAME` | 409 | Category / expense category name already used in this business |
| `DUPLICATE_SKU` | 409 | Product SKU already used in this business (`details[].field = "sku"`) |
| `INSUFFICIENT_STOCK` | 409 | Sale or stock-out would take a product below zero (`details[].field = "items.<i>.quantity"` or `"quantity"`) |
| `INVALID_STATE` | 409 | Action not allowed in the current state (refund non-completed sale, commit non-validated import, edit owner role…) |
| `LAST_OWNER` | 409 | Would leave the business without an active owner |
| `PRODUCT_IN_USE` | 409 | Product has sale history and cannot be deleted |
| `CATEGORY_IN_USE` | 409 | Category/expense category still has records and cannot be deleted |
| `IMPORT_FILE_INVALID` | 422 | File unreadable, wrong format or empty |
| `AI_PROVIDER_UNAVAILABLE` | 503 | Assistant model could not be reached |
| `RATE_LIMITED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Unexpected error |
| `SERVICE_UNAVAILABLE` | 503 | Temporary outage |

Client-side only (never sent by the server, produced by the frontend service layer):

| Code | Origin | Meaning |
| --- | --- | --- |
| `NETWORK_ERROR` | `http-client.ts` | `fetch` failed (offline, DNS, CORS) |
| `INVALID_RESPONSE` | `http-client.ts` | Envelope shape did not match the contract |
| `HTTP_<status>` | `http-client.ts` | Non-2xx response without a valid error envelope |
| `DEMO_NOT_AVAILABLE` | mock layer (status 501) | Module has no preview mock yet; connect the API or finish the module |

---

## 4. Pagination, filtering, sorting

- `page` — 1-based, default `1`; values `< 1` → `400`.
- `page_size` — default `20`, minimum `1`, maximum `100`; values above 100 are clamped to 100 (or
  rejected with `422`; the backend must document which; clamping is recommended).
- `meta.pagination` always carries `page`, `page_size`, `total_items`, `total_pages`
  (`total_pages = 0` when `total_items = 0`).
- A page beyond the last returns `200` with `data: []` and accurate pagination.
- **Search** (`search`): case-insensitive contains match on the fields listed per endpoint. Trimmed;
  empty string treated as absent.
- **Date filters** (`date_from`, `date_to`): inclusive calendar dates compared against `DATE` columns.
  `date_from > date_to` → `422 VALIDATION_ERROR`. Maximum span where stated (reports/dashboard: 366
  days).
- **Sorting**: `sort=<field>` ascending, `sort=-<field>` descending. Default and allowed values are
  listed per list endpoint. Any other value → `422 VALIDATION_ERROR` with `field: "sort"`.
- **Booleans in query strings**: `true` / `false`.
- **Unknown query parameters** are ignored.

---

## 5. Shared object shapes

Full field tables live in `DATA_MODELS.md`; the shapes referenced most often:

```jsonc
// User
{ "id": "uuid", "full_name": "Nusrat Jahan", "email": "owner@bizmind.ai",
  "phone": "+880 1711-234567", "avatar_url": null, "created_at": "2025-10-18T06:20:00Z" }

// AuthTokens
{ "access_token": "…", "refresh_token": "…", "token_type": "Bearer", "expires_in": 900 }

// AuthSession
{ "user": { /* User */ }, "tokens": { /* AuthTokens */ } }

// MessageResponse
{ "message": "…" }

// BusinessMembership
{ "id": "uuid", "business_id": "uuid", "user_id": "uuid", "role": "owner",
  "status": "active", "is_default": true, "created_at": "…",
  "business": { "id": "uuid", "name": "Nova Threads", "business_type": "clothing",
                "currency": "BDT", "logo_url": null } }
```

---

## 6. Auth endpoints

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `POST /auth/register` | Public | Create an account and start a session |
| `POST /auth/login` | Public | Sign in |
| `POST /auth/refresh` | Public (refresh token in body) | Rotate tokens |
| `POST /auth/logout` | Bearer | Revoke the session's refresh tokens |
| `POST /auth/forgot-password` | Public | Request a reset link |
| `POST /auth/change-password` | Bearer | Change password |
| `GET /auth/me` | Bearer | Current user profile |
| `PATCH /auth/me` | Bearer | Update own profile |

### 6.1 `POST /auth/register`

Request:

```json
{ "full_name": "Nusrat Jahan", "email": "nusrat@example.com", "password": "StrongPass1" }
```

Validation: `full_name` 2–80 chars after trim; `email` valid, ≤ 254 chars, stored lower-cased;
`password` 8–72 chars with at least one letter and one digit (same rules as the frontend Zod schema).

Response `201`: `AuthSession`.

Errors: `422 VALIDATION_ERROR`; `409 EMAIL_ALREADY_EXISTS` (`details[0].field = "email"`).

Side effects: creates `users` row; no business is created automatically (the onboarding flow creates
the first business with `POST /businesses`).

### 6.2 `POST /auth/login`

Request: `{ "email": "owner@bizmind.ai", "password": "…" }`

Response `200`:

```json
{
  "success": true,
  "data": {
    "user": { "id": "…", "full_name": "Nusrat Jahan", "email": "owner@bizmind.ai", "phone": null, "avatar_url": null, "created_at": "…" },
    "tokens": { "access_token": "…", "refresh_token": "…", "token_type": "Bearer", "expires_in": 900 }
  }
}
```

Errors: `422` missing fields; `401 INVALID_CREDENTIALS` (identical for unknown email and wrong
password); `403 ACCOUNT_DISABLED`; `429 RATE_LIMITED`.

### 6.3 `POST /auth/refresh`

Request: `{ "refresh_token": "…" }` → Response `200`: `AuthTokens`.

Errors: `401 INVALID_TOKEN` (expired, revoked, reused). `422` when the field is missing.

### 6.4 `POST /auth/logout`

No request body. Response `200`: `{ "message": "Signed out." }`. Idempotent: an already revoked session
still returns `200`.

### 6.5 `POST /auth/forgot-password`

Request: `{ "email": "…" }`. Response `200`: `{ "message": "If an account exists for that email, a password reset link is on its way." }` — **always the same response**, whether or not the account exists. `422` only for an invalid email format.

### 6.6 `POST /auth/change-password`

Request: `{ "current_password": "…", "new_password": "…" }`. Response `200`: `MessageResponse`.
Errors: `422 VALIDATION_ERROR` (new password rules), `422 INVALID_CURRENT_PASSWORD`. Revokes all other
refresh tokens of the user.

### 6.7 `GET /auth/me` → `200 User`

### 6.8 `PATCH /auth/me`

Request (any subset): `{ "full_name"?: string, "phone"?: string | null, "avatar_url"?: string | null }`
→ `200 User`. Errors: `422`.

---

## 7. Business and membership endpoints

| Method & path | Permission | Purpose |
| --- | --- | --- |
| `GET /me/businesses` | authenticated | Memberships of the caller |
| `POST /businesses` | authenticated | Create a business (caller becomes Owner) |
| `GET /businesses/{business_id}` | any active member | Business profile |
| `PATCH /businesses/{business_id}` | `settings:manage` (Owner) | Update business profile and preferences |
| `GET /businesses/{business_id}/members` | `settings:view` (Owner) | List members |
| `POST /businesses/{business_id}/members` | `members:manage` (Owner) | Invite a member |
| `PATCH /businesses/{business_id}/members/{member_id}` | `members:manage` (Owner) | Change a member's role |
| `DELETE /businesses/{business_id}/members/{member_id}` | `members:manage` (Owner) | Remove a member |

### 7.1 `GET /me/businesses`

Returns `200` with `data: BusinessMembership[]` — only memberships with `status = "active"` for the
authenticated user. Order: default business first, then oldest membership first. Each entry embeds the
compact `business` summary the frontend needs for the business switcher.

### 7.2 `POST /businesses`

Request:

```json
{
  "name": "Nova Threads",
  "business_type": "clothing",
  "currency": "BDT",
  "phone": "+880 1711-234567",
  "address": "House 12, Road 5, Dhanmondi, Dhaka 1205",
  "invoice_prefix": "NT"
}
```

- Required: `name` (2–120 chars), `business_type` (`clothing | grocery | electronics | general_retail | other`).
- Optional: `currency` (default `BDT`), `phone`, `address`, `invoice_prefix` (1–12 chars, upper-cased;
  server derives one from the name when omitted).
- Server sets `timezone = "Asia/Dhaka"` (until an editable field exists on the frontend),
  `low_stock_threshold_default = 5`, `logo_url = null`.

Response `201`: `Business`. Side effect: an `owner` membership (`status = "active"`) is created for the
caller; if it is the user's first business it becomes `is_default = true`.

### 7.3 `GET /businesses/{business_id}` → `200 Business`

### 7.4 `PATCH /businesses/{business_id}`

Request: any subset of `BusinessUpdatePayload` — `name`, `business_type`, `currency`, `timezone`,
`phone`, `address`, `logo_url`, `invoice_prefix`, `low_stock_threshold_default` (integer ≥ 0).
Response `200 Business`. Permission: `settings:manage` (Owner). Changing `currency` affects how new
amounts are displayed; it does not convert existing records.

### 7.5 Members

`BusinessMember` shape:

```json
{
  "id": "uuid", "business_id": "uuid",
  "user": { "id": "uuid", "full_name": "Rafiq Hasan", "email": "rafiq@example.com" },
  "role": "manager", "status": "active", "created_at": "2026-03-01T08:00:00Z"
}
```

- `GET …/members?search=&status=` → `200 BusinessMember[]` (not paginated). `search` matches name or
  email; `status` filters `active | invited | suspended`.
- `POST …/members` — request `{ "email": "rafiq@example.com", "role": "manager" }` where `role` is one
  of `manager | staff | viewer` (`owner` is rejected with `422`). Response `201 BusinessMember` with
  `status = "invited"` when the email is not yet a user, or `"active"` when an existing user is added.
  Errors: `422`, `409 ALREADY_MEMBER`, `409 EMAIL_ALREADY_EXISTS` (pending invite for that email).
- `PATCH …/members/{member_id}` — request `{ "role": "staff" }`. Response `200 BusinessMember`.
  Errors: `409 INVALID_STATE` when the target is an owner; `409 LAST_OWNER` where applicable.
- `DELETE …/members/{member_id}` → `204`. The owner membership cannot be removed through this endpoint
  (`409 INVALID_STATE`); `409 LAST_OWNER` protects the final active owner.

---

## 8. Dashboard endpoint

### `GET /businesses/{business_id}/dashboard/overview`

Permission: `dashboard:view` (all roles).

| Query | Type | Notes |
| --- | --- | --- |
| `preset` | `today` \| `7d` \| `month` \| `custom` | Required |
| `from` | `YYYY-MM-DD` | Required when `preset = custom` (inclusive) |
| `to` | `YYYY-MM-DD` | Required when `preset = custom` (inclusive); must not be in the future |

Range resolution (calendar dates in the business's timezone):

| Preset | From | To |
| --- | --- | --- |
| `today` | today | today |
| `7d` | today − 6 days | today |
| `month` | first day of the current month | today |
| `custom` | `from` | `to` |

Validation for `custom` (identical to the frontend `CustomRangeForm`): both dates present and valid;
`from ≤ to`; `to ≤ today (business timezone)`; `(to − from) + 1 ≤ 366` days. Any violation →
`422 VALIDATION_ERROR` with `details[].field` set to `from` or `to`. The server never silently swaps
dates.

Response `200`: `DashboardOverview`.

```jsonc
{
  "success": true,
  "data": {
    "business_id": "b0000000-0000-4000-8000-000000000001",
    "range": { "preset": "7d", "from": "2026-12-20", "to": "2026-12-26", "label": "20 Dec – 26 Dec 2026" },
    "currency": "BDT",
    "generated_at": "2026-12-26T14:05:11Z",
    "kpis": {
      "total_revenue":   { "value": "84250.00", "change_percent": 8.4,  "trend": "up",   "comparison_label": "vs previous 7 days" },
      "net_profit":      { "value": "21890.50", "change_percent": 3.1,  "trend": "up",   "comparison_label": "vs previous 7 days" },
      "total_expenses":  { "value": "23610.00", "change_percent": 5.2,  "trend": "up",   "comparison_label": "vs previous 7 days" },
      "total_orders":    { "value": "96",       "change_percent": 4.0,  "trend": "up",   "comparison_label": "vs previous 7 days" },
      "products_in_stock": { "value": "34", "change_percent": -2.9, "trend": "down", "comparison_label": "vs previous 7 days", "hint": "of 41 active SKUs" }
    },
    "sales_trends": {
      "daily":   [ { "label": "13 Dec", "period_start": "2026-12-13", "revenue": "9840.00", "orders": 11 } ],
      "weekly":  [ { "label": "2 – 8 Nov", "period_start": "2026-11-02", "revenue": "61240.00", "orders": 74 } ],
      "monthly": [ { "label": "Jul 2026", "period_start": "2026-07-01", "revenue": "268900.00", "orders": 318 } ]
    },
    "period_comparison": [
      { "label": "20 Dec", "revenue": "9120.00", "expenses": "3010.00", "profit": "2560.00" }
    ],
    "top_products": [
      { "product_id": "uuid", "name": "Linen Panjabi", "sku": "NT-PNJ-014", "units_sold": 14, "revenue": "22400.00", "share_percent": 26.6 }
    ],
    "category_sales": [
      { "category_id": "uuid", "name": "Panjabi", "revenue": "31200.00", "share_percent": 37.0 }
    ],
    "inventory_status": { "in_stock": 34, "low_stock": 5, "out_of_stock": 2, "total_products": 41 },
    "low_stock_alerts": [
      { "product_id": "uuid", "name": "Cotton Kurta (M)", "sku": "NT-KRT-003", "current_stock": 3, "low_stock_threshold": 8, "status": "low_stock" }
    ],
    "recent_transactions": [
      { "id": "uuid", "invoice_number": "NT-202612-0042", "sale_date": "2026-12-26", "customer_name": "Walk-in customer",
        "total_amount": "3600.00", "discount": "200.00", "net_amount": "3400.00", "payment_method": "mobile_banking", "status": "completed", "items_count": 2 }
    ],
    "insights": [
      { "id": "ins-1", "category": "inventory", "title": "5 products are close to running out", "description": "…", "metric_label": "Low stock", "metric_value": "5 SKUs" }
    ],
    "insights_source": "ai"
  }
}
```

Field rules:

- **`kpis.*.value`** — money KPIs as decimal strings; `total_orders` and `products_in_stock` as integer
  strings. `change_percent` is a number (1 decimal recommended); `trend` reflects the sign
  (`up`/`down`/`flat`, where `|change| < 0.05` is `flat`). `hint` is optional.
- **Previous period** (for `change_percent`, `comparison_label`): the equal-length window immediately
  before `from`. For `today` it is yesterday. For `month` it is the preceding period of the same number
  of days. When the previous value is 0, `change_percent` is `0` and `trend` is `"flat"`.
- **`sales_trends`** — rolling windows anchored on today (business timezone), independent of the
  selected range: `daily` 14 points (today − 13 … today), `weekly` 8 points (8 seven-day buckets ending
  today), `monthly` 6 points (6 calendar months ending with the current month). `label` is display
  ready.
- **`period_comparison`** — buckets covering the selected range: one per day when the range is ≤ 31
  days, per week when ≤ 180 days, otherwise per month. `profit = revenue − expenses` here (operating
  view excluding COGS), matching the mock. `net_profit` KPI uses COGS (see `DATABASE_DESIGN.md §5.3`).
- **`insights_source`** — `"ai"` when insights were produced by the backend insight pipeline for this
  request; `"demo"` for authored sample content. The frontend labels anything other than `"ai"` as
  sample insights. The real backend must never return `"demo"`.
- **`recent_transactions`** — up to 8 most recent sales in the selected range (or overall if none in
  range), newest first.

---

## 9. Module endpoints

### 9.1 Categories

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/categories` | `products:view` | — | `200 Category[]` (sorted by name; includes read-only `product_count`) |
| `POST /businesses/{business_id}/categories` | `categories:manage` | `{ name, description? }` | `201 Category` |
| `PATCH /businesses/{business_id}/categories/{category_id}` | `categories:manage` | `{ name?, description? }` | `200 Category` |
| `DELETE /businesses/{business_id}/categories/{category_id}` | `categories:manage` | — | `204` — products in the category become uncategorised (`category_id = null`) |

Validation: `name` 1–80 chars, unique per business case-insensitively (`409 DUPLICATE_NAME`, `details[].field = "name"`); `description` ≤ 400 chars or `null`.

### 9.2 Products

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/products` | `products:view` | query below | `200 PagedResult<Product>` |
| `POST /businesses/{business_id}/products` | `products:manage` | `ProductPayload` | `201 Product` |
| `GET /businesses/{business_id}/products/{product_id}` | `products:view` | — | `200 Product` |
| `PATCH /businesses/{business_id}/products/{product_id}` | `products:manage` | `Partial<ProductPayload>` | `200 Product` |
| `DELETE /businesses/{business_id}/products/{product_id}` | `products:manage` | — | `204`, or `409 PRODUCT_IN_USE` |

List query:

| Param | Notes |
| --- | --- |
| `page`, `page_size` | §4 |
| `search` | Matches `name` or `sku`, case-insensitive contains |
| `category_id` | UUID; also accepts `uncategorized` to match `category_id IS NULL` |
| `stock_status` | `in_stock` \| `low_stock` \| `out_of_stock` (derived, see `DATABASE_DESIGN.md §5.1`) |
| `sort` | `name`, `-name`, `selling_price`, `-selling_price`, `current_stock`, `-current_stock`, `created_at`, `-created_at`; default `-created_at` |

`ProductPayload`:

```json
{
  "name": "Linen Panjabi",
  "sku": "NT-PNJ-014",
  "category_id": "uuid-or-null",
  "purchase_price": "1250.00",
  "selling_price": "2100.00",
  "current_stock": 24,
  "low_stock_threshold": 8,
  "description": "Breathable summer linen, regular fit."
}
```

- `name` 1–160 chars; `sku` 1–64 chars, unique per business case-insensitively (`409 DUPLICATE_SKU`);
  `category_id` must be a category of the same business or `null` (`404` otherwise);
  `purchase_price`, `selling_price` decimal strings ≥ 0; `current_stock` integer ≥ 0 (**create only** —
  omitted or rejected with `422` on PATCH; stock changes go through `/inventory/movements`);
  `low_stock_threshold` integer ≥ 0; `description` ≤ 1000 chars or `null`.
- On create with `current_stock > 0` the server records an `opening` stock movement so the ledger
  reconciles with the balance.
- `DELETE` succeeds only when the product has no sale history; otherwise `409 PRODUCT_IN_USE`.
- `Product.category` is included on single-product GET; on list responses it is included when
  `include=category` is passed (optional query parameter; otherwise omitted).

### 9.3 Sales

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/sales` | `sales:view` | query below | `200 PagedResult<SaleSummary>` |
| `POST /businesses/{business_id}/sales` | `sales:manage` | `SaleCreatePayload` | `201 Sale` |
| `GET /businesses/{business_id}/sales/{sale_id}` | `sales:view` | — | `200 Sale` (with `sale_items`) |
| `POST /businesses/{business_id}/sales/{sale_id}/refund` | `sales:manage` | — | `200 Sale` (status `refunded`) |
| `GET /businesses/{business_id}/sales/{sale_id}/invoice` | `sales:view` | — | `200 { invoice_url, invoice_number }` |

List query: `page`, `page_size`, `date_from`, `date_to` (on `sale_date`, inclusive),
`status` (`completed | pending | refunded | cancelled`), `payment_method`
(`cash | card | mobile_banking | bank_transfer | other`), `search` (invoice number or customer name),
`sort` (`-sale_date` default, `sale_date`, `-net_amount`, `net_amount`).

`SaleCreatePayload`:

```json
{
  "sale_date": "2026-12-26",
  "customer_name": "Rafiq Hasan",
  "items": [
    { "product_id": "uuid", "quantity": 2 },
    { "product_id": "uuid", "quantity": 1, "unit_price": "1950.00" }
  ],
  "discount": "200.00",
  "payment_method": "mobile_banking",
  "status": "completed",
  "notes": null
}
```

- `items` — at least 1 line. `quantity` integer ≥ 1. `unit_price` optional decimal string ≥ 0; when
  omitted the product's current `selling_price` is used.
- `discount` — decimal string ≥ 0 and ≤ sum of line totals; default `"0.00"`.
- `payment_method` — required. `status` — `completed` (default) or `pending`. `sale_date` — defaults to
  today in the business timezone; may be backdated; must not be in the future.
- Server computes `line_total = quantity × unit_price`, `total_amount = Σ line_total`,
  `net_amount = total_amount − discount`, snapshots `product_name`, `sku`, `unit_cost`
  (`purchase_price` at sale time), allocates `invoice_number` (`{invoice_prefix}-{YYYYMM}-{seq}`).
- `completed` sales deduct stock atomically (`sale` movements) and fail with
  `409 INSUFFICIENT_STOCK` (with the offending `items[i].quantity`) when stock is insufficient.
  `pending` sales do not touch stock.

Errors: `404 NOT_FOUND` (product not in this business), `409 INSUFFICIENT_STOCK`, `422 VALIDATION_ERROR`.

Refund: only `completed` → `refunded`; records `return` movements and restores stock. Any other status →
`409 INVALID_STATE`. Refund notes (optional) are not part of v1.

Invoice: `invoice_url` is a short-lived signed URL (proposed 15 minutes) to a server-rendered PDF.

### 9.4 Expenses and expense categories

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/expenses` | `expenses:view` | query below | `200 PagedResult<Expense>` |
| `POST /businesses/{business_id}/expenses` | `expenses:manage` | `ExpensePayload` | `201 Expense` |
| `GET /businesses/{business_id}/expenses/{expense_id}` | `expenses:view` | — | `200 Expense` |
| `PATCH /businesses/{business_id}/expenses/{expense_id}` | `expenses:manage` | `Partial<ExpensePayload>` | `200 Expense` |
| `DELETE /businesses/{business_id}/expenses/{expense_id}` | `expenses:manage` | — | `204` |
| `GET /businesses/{business_id}/expenses/summary` | `expenses:view` | `date_from`, `date_to` | `200 ExpenseSummary` |
| `GET /businesses/{business_id}/expense-categories` | `expenses:view` | — | `200 ExpenseCategory[]` (with `expense_count`) |
| `POST /businesses/{business_id}/expense-categories` | `expenses:manage` | `{ name, description? }` | `201 ExpenseCategory` |
| `PATCH /businesses/{business_id}/expense-categories/{category_id}` | `expenses:manage` | `{ name?, description? }` | `200 ExpenseCategory` |
| `DELETE /businesses/{business_id}/expense-categories/{category_id}` | `expenses:manage` | — | `204`, or `409 CATEGORY_IN_USE` |

List query: `page`, `page_size`, `date_from`, `date_to` (on `expense_date`, inclusive), `category_id`,
`payment_method`, `search` (description or reference), `sort` (`-expense_date` default, `expense_date`,
`-amount`, `amount`).

`ExpensePayload`:

```json
{
  "category_id": "uuid",
  "description": "December shop rent",
  "amount": "18000.00",
  "expense_date": "2026-12-01",
  "payment_method": "bank_transfer",
  "reference": "RENT-2026-12"
}
```

Validation: `category_id` must belong to the business (`404`/`422`); `description` 1–300 chars;
`amount` decimal string > 0; `expense_date` valid date, not in the future; `payment_method` enum;
`reference` ≤ 100 chars or `null`.

Summary: `date_from`/`date_to` default to the current month (business timezone); both optional but
validated together (`from ≤ to`, span ≤ 366 days). Response `ExpenseSummary`:

```json
{
  "range": { "from": "2026-12-01", "to": "2026-12-26" },
  "total_amount": "56420.00",
  "transaction_count": 17,
  "by_category": [ { "category_id": "uuid", "name": "Rent", "amount": "18000.00", "share_percent": 31.9 } ],
  "monthly": [ { "month": "2026-07", "amount": "41800.00" } ]
}
```

`by_category` sorted by amount descending; `share_percent` sums to 100 (±0.1 rounding). `monthly`
covers up to the last 12 months ending with the month of `date_to`.

### 9.5 Inventory

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/inventory/summary` | `inventory:view` | — | `200 InventorySummary` |
| `GET /businesses/{business_id}/inventory/stock` | `inventory:view` | query below | `200 PagedResult<StockLevelRow>` |
| `GET /businesses/{business_id}/inventory/movements` | `inventory:view` | query below | `200 PagedResult<StockMovement>` |
| `POST /businesses/{business_id}/inventory/movements` | `inventory:manage` | `StockMovementCreatePayload` | `201 StockMovement` |

Stock list query: `page`, `page_size`, `search` (name or SKU), `status`
(`in_stock | low_stock | out_of_stock`), `category_id`, `sort` (`name` default, `-name`,
`current_stock`, `-current_stock`, `-stock_value`).

Movements query: `page`, `page_size`, `product_id`, `movement_type`
(`in | out | adjustment | sale | return | opening`), `date_from`, `date_to` (inclusive calendar dates
in the business timezone applied to `occurred_at`), `sort` (`-occurred_at` default, `occurred_at`).
`product` (id, name, sku) is embedded on each row.

Manual movement request:

```json
{
  "product_id": "uuid",
  "movement_type": "adjustment",
  "quantity": -3,
  "unit_cost": null,
  "note": "Stock count correction after physical count",
  "occurred_at": "2026-12-26T10:00:00Z"
}
```

- `movement_type` in the request: `in` | `out` | `adjustment` only (`sale`, `return`, `opening` are
  created by the system; sending them → `422`).
- `quantity`: integer ≥ 1 for `in` and `out`; a **signed non-zero integer** for `adjustment`
  (positive adds stock, negative removes stock). In responses every movement keeps the same rule:
  `in`, `out`, `sale`, `return`, `opening` carry positive quantities; `adjustment` carries its signed
  delta.
- `note`: optional ≤ 400 chars; **required** for `adjustment` (stock corrections need a reason).
- `unit_cost`: optional decimal string ≥ 0 (purchase cost per unit for `in`).
- `occurred_at`: optional ISO timestamp, defaults to now, must not be in the future.
- Effect: inserts the ledger row and updates `products.current_stock` atomically. Removing more than
  is available → `409 INSUFFICIENT_STOCK` with `details[].field = "quantity"`. Crossing to zero creates
  an `out_of_stock` notification; crossing the threshold creates a `low_stock` notification (subject to
  throttling, at most one per product per day per type).

`InventorySummary`:

```json
{
  "total_products": 41,
  "in_stock": 34,
  "low_stock": 5,
  "out_of_stock": 2,
  "stock_value": "486250.00",
  "low_stock_products": [
    { "product_id": "uuid", "name": "Cotton Kurta (M)", "sku": "NT-KRT-003", "current_stock": 3, "low_stock_threshold": 8, "status": "low_stock" }
  ]
}
```

Counts consider active products only; `stock_value = Σ current_stock × purchase_price`;
`low_stock_products` lists `low_stock` and `out_of_stock` products, most urgent first (out of stock
first, then lowest stock), capped at 50.

### 9.6 Data import

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `POST /businesses/{business_id}/imports` | `imports:manage` | `multipart/form-data`: `file`, `entity_type` | `201 ImportJob` |
| `GET /businesses/{business_id}/imports` | `imports:manage` | `page`, `page_size`, `entity_type`, `status` | `200 PagedResult<ImportJob>` |
| `GET /businesses/{business_id}/imports/{job_id}` | `imports:manage` | — | `200 ImportJob` |
| `GET /businesses/{business_id}/imports/{job_id}/preview` | `imports:manage` | — | `200 ImportPreview` |
| `POST /businesses/{business_id}/imports/{job_id}/validate` | `imports:manage` | `{ "mapping": { … } }` | `200 ImportValidationResult` |
| `POST /businesses/{business_id}/imports/{job_id}/commit` | `imports:manage` | `{ "mapping": { … }, "duplicate_strategy": "skip" }` | `200 ImportResult` |

**Upload limits:** `.csv`, `.xlsx`, `.xls`; maximum 10 MB (`413`); maximum 5,000 data rows (`422`);
first worksheet only for spreadsheets; first row is the header. Invalid/empty file →
`422 IMPORT_FILE_INVALID`. `entity_type` ∈ `products | sales | expenses`. The job starts as `uploaded`
(→ `mapping_required` once headers are parsed).

**Preview** (`ImportPreview`): detected `columns` (header names) and up to 10 `sample_rows` as objects
keyed by header, plus `total_rows`.

**Mapping:** `ImportColumnMapping` maps a system field to an uploaded column header or `null`:

| Entity | Required system fields | Optional system fields |
| --- | --- | --- |
| `products` | `name`, `sku`, `purchase_price`, `selling_price`, `current_stock`, `low_stock_threshold` | `category`, `description` |
| `sales` | `sale_date`, `sku` (must match an existing product in this business), `quantity`, `payment_method` | `customer_name`, `unit_price`, `discount`, `notes` |
| `expenses` | `expense_date`, `category` (matched by name, created when missing), `description`, `amount`, `payment_method` | `reference` |

Missing required mapping → `422 VALIDATION_ERROR` (`details[].field = "mapping.<field>"`).

**Validate** returns:

```json
{
  "job_id": "uuid",
  "status": "validated",
  "summary": { "total_rows": 250, "valid_rows": 236, "error_rows": 9, "duplicate_rows": 5 },
  "issues": [ { "row_number": 14, "field": "selling_price", "code": "invalid_decimal", "message": "Selling price must be a number of 0 or more.", "value": "two thousand" } ],
  "duplicates": [ { "row_number": 31, "key": "NT-PNJ-014", "field": "sku", "existing_record_id": "uuid", "reason": "SKU already exists in this business." } ],
  "rows": [ { "row_number": 2, "data": { "name": "Linen Panjabi", "sku": "NT-PNJ-014" }, "status": "valid", "errors": [] } ]
}
```

- `row_number` is the spreadsheet row (header = 1, first data row = 2).
- Row `status` ∈ `valid | warning | error | duplicate` (`imported` / `skipped` are used in history
  views after commit). `rows` includes all error/duplicate rows and up to 200 valid rows.
- Job status becomes `validated` when at least one row is valid, otherwise `failed`.

**Commit** re-validates with the submitted mapping inside one transaction (the latest validation is
stored on the job), applies the duplicate strategy — `skip` (leave existing, count skipped), `update`
(overwrite existing product/expense by key), `fail` (any duplicate aborts the commit with
`409 CONFLICT` + `details`) — and returns `ImportResult`. Only `validated` jobs can be committed; a
completed job cannot be committed again (`409 INVALID_STATE`). Products created via import with stock
record an `opening` movement; sales are created with the same rules as `POST /sales`.

### 9.7 AI Business Assistant

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/assistant/conversations` | `assistant:use` | `page`, `page_size`, `search` (title) | `200 PagedResult<AssistantConversation>` (most recently updated first) |
| `GET /businesses/{business_id}/assistant/conversations/{conversation_id}` | `assistant:use` | — | `200 AssistantConversationDetail` |
| `POST /businesses/{business_id}/assistant/messages` | `assistant:use` | `SendAssistantMessagePayload` | `201 AssistantReply` |
| `DELETE /businesses/{business_id}/assistant/conversations/{conversation_id}` | `assistant:use` | — | `204` |

`POST …/assistant/messages` request:

```json
{ "conversation_id": "uuid-or-null", "message": "Why did profit drop this week?", "language": "en" }
```

- `message` 1–2,000 chars after trim. `language` ∈ `en | bn` (the language of the reply; the server
  may mirror the detected language if omitted — the field is required in v1).
- When `conversation_id` is `null` a new conversation is created with an auto-generated `title`
  (first ~60 characters of the message).
- Response `201 AssistantReply`:

```json
{
  "conversation_id": "uuid",
  "user_message": { "id": "uuid", "conversation_id": "uuid", "role": "user", "content": "Why did profit drop this week?", "language": "en", "status": "complete", "created_at": "2026-12-26T14:20:01Z" },
  "assistant_message": {
    "id": "uuid", "conversation_id": "uuid", "role": "assistant",
    "content": "Net profit for the last 7 days is ৳21,890 — about 8% lower than the previous week, mainly because …",
    "language": "en", "status": "complete", "created_at": "2026-12-26T14:20:04Z",
    "metadata": { "provider": "…", "model": "…", "source": "llm", "intent": "profit_change", "data_as_of": "2026-12-26T14:19:58Z" }
  },
  "suggested_follow_ups": ["Which products had the lowest margin this week?", "How much did expenses change?"]
}
```

- Every LLM-generated answer carries `metadata.source = "llm"` and `data_as_of` (the freshness of the
  data used). `"rules"` is allowed for deterministic template answers. `"demo"` exists only so the
  preview layer can mark sample content; the real API never returns it.
- The assistant must answer only from the business's own data and clearly say when data is
  insufficient. Conversations are private to the user who created them.
- Errors: `422 VALIDATION_ERROR`; `429 RATE_LIMITED`; `503 AI_PROVIDER_UNAVAILABLE` (the user message
  is stored with `status = "failed"` and no assistant message). Conversation not owned by the caller
  or another business → `404 NOT_FOUND`.

### 9.8 Notifications

| Method & path | Permission | Request | Response |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/notifications` | `notifications:view` | `page`, `page_size`, `is_read` (`true`/`false`), `type` | `200 PagedResult<Notification>` (newest first) |
| `GET /businesses/{business_id}/notifications/badge` | `notifications:view` | — | `200 NotificationBadge` |
| `POST /businesses/{business_id}/notifications/{notification_id}/read` | `notifications:view` | — | `200 Notification` (`is_read = true`, `read_at` set). Idempotent |
| `POST /businesses/{business_id}/notifications/read-all` | `notifications:view` | — | `200 { "updated_count": 3 }` |
| `DELETE /businesses/{business_id}/notifications/{notification_id}` | `notifications:view` | — | `204` |

`NotificationBadge`: `{ "unread_count": 3, "latest": Notification[] }` — `unread_count` across all
unread notifications for the caller in this business; `latest` holds the 5 most recent notifications
newest first, read or unread (the popover renders read items with a quieter style). Only
notifications addressed to the caller (`user_id = caller`) or to everyone (`user_id IS NULL`) are
visible, so members never see each other's notifications.

---

## 10. Report schemas

| Method & path | Permission | Query | Returns |
| --- | --- | --- | --- |
| `GET /businesses/{business_id}/reports/sales` | `analytics:view` | report params | `ReportDocument` |
| `GET /businesses/{business_id}/reports/profit-loss` | `analytics:view` | report params | `ReportDocument` |
| `GET /businesses/{business_id}/reports/expenses` | `analytics:view` | report params | `ReportDocument` |
| `GET /businesses/{business_id}/reports/product-performance` | `analytics:view` | report params | `ReportDocument` |
| `GET /businesses/{business_id}/reports/inventory` | `analytics:view` | — | `ReportDocument` |
| `GET /businesses/{business_id}/reports/monthly-comparison` | `analytics:view` | `months` (1–24, default 6) | `ReportDocument` |
| `GET /businesses/{business_id}/reports/{report_type}/export` | `analytics:view` | report params + `format=pdf\|xlsx` | `ExportResult` |

**Report params** (`ReportParams`): `preset` (`today | 7d | 30d | month | custom`), `date_from`,
`date_to` (required with `custom`; inclusive; `from ≤ to`; `to ≤ today`; span ≤ 366 days),
`group_by` (`day | week | month`). Resolution: `today` = today; `7d` = today − 6 … today; `30d` =
today − 29 … today; `month` = first of month … today; `custom` = given dates. Default when no params:
last 30 days. Default `group_by`: `day` for spans ≤ 31 days, `week` for ≤ 180 days, `month` otherwise.

`report_type` in the export path is the enum value: `sales`, `profit_loss`, `expenses`,
`product_performance`, `inventory`, `monthly_comparison`. Export ignores line-level charts and returns
`ExportResult`:

```json
{ "report_type": "profit_loss", "format": "pdf", "file_name": "profit-loss-2026-11-27_2026-12-26.pdf", "download_url": "https://…", "expires_at": "2026-12-26T14:40:00Z" }
```

`download_url` is short-lived (proposed 15 minutes). `report_type = inventory` with date params ignores
them (current snapshot); exports still accept `format`.

### 10.1 `ReportDocument` envelope

```json
{
  "report_type": "profit_loss",
  "title": "Profit & Loss — 27 Nov – 26 Dec 2026",
  "generated_at": "2026-12-26T14:05:11Z",
  "currency": "BDT",
  "range": { "from": "2026-11-27", "to": "2026-12-26", "group_by": "week" },
  "summary": [ { "key": "net_profit", "label": "Net profit", "value": "84210.50", "format": "currency", "change_percent": 6.2 } ],
  "table": {
    "columns": [ { "key": "period", "label": "Period", "data_type": "string", "align": "left" } ],
    "rows": [ { "period": "27 Nov – 3 Dec", "revenue": "61020.00" } ],
    "totals": { "revenue": "268450.00" }
  },
  "chart": { "labels": ["27 Nov – 3 Dec"], "series": [ { "name": "Revenue", "data": [61020] } ] },
  "notes": ["Figures use completed sales only."]
}
```

- Money values in `summary[].value` are 2-decimal strings; `table.rows` money cells are 2-decimal
  strings as well (numbers in `chart.series[].data` are JSON numbers for plotting). Percent cells are
  JSON numbers (1 decimal) or numeric strings formatted as numbers — the frontend formats per
  `data_type`.
- `change_percent` on summary items compares with the immediately preceding window of equal length
  (`null`/omitted when not meaningful, e.g. inventory).
- `chart.series[].data` is aligned index-by-index with `chart.labels`. `chart` is `null` when the
  report has no chart.
- `summary[].format` ∈ `currency | number | percent | text`.
- `table.columns[].data_type` ∈ `string | number | currency | date | percent`; `align` defaults to
  `left` for string/date, `right` for number/currency/percent.

### 10.2 Per-report keys

Every report must return **all** rows below. Extra keys must not be introduced without updating this
document and `DATA_MODELS.md`.

#### `sales`

- **Summary:** `total_revenue` (currency), `total_orders` (number), `average_order_value` (currency),
  `total_discount` (currency), `change_percent` (percent).
- **Table columns:** `sale_date` (date), `invoice_number` (string), `customer_name` (string),
  `items_count` (number), `total_amount` (currency), `discount` (currency), `net_amount` (currency),
  `payment_method` (string), `status` (string).
- **Totals:** `total_amount`, `discount`, `net_amount` (all currency); `items_count` (number).
- **Chart:** labels = grouped periods; series `Revenue` (net revenue per period, numeric).

#### `profit_loss`

- **Summary:** `revenue` (currency), `cogs` (currency), `gross_profit` (currency), `expenses`
  (currency), `net_profit` (currency), `net_margin` (percent).
- **Table columns:** `period` (string), `revenue` (currency), `cogs` (currency), `gross_profit`
  (currency), `expenses` (currency), `net_profit` (currency), `net_margin` (percent).
- **Totals:** `revenue`, `cogs`, `gross_profit`, `expenses`, `net_profit` (currency); `net_margin`
  (percent).
- **Chart:** labels = periods; series `Revenue`, `Expenses`, `Net Profit`.

#### `expenses`

- **Summary:** `total_expenses` (currency), `transaction_count` (number), `largest_category` (text),
  `average_expense` (currency).
- **Table columns:** `expense_date` (date), `category` (string), `description` (string),
  `payment_method` (string), `reference` (string), `amount` (currency).
- **Totals:** `amount` (currency).
- **Chart:** labels = periods; series `Expenses`.

#### `product_performance`

- **Summary:** `products_sold` (number, distinct products with sales), `units_sold` (number),
  `top_product` (text), `top_product_revenue` (currency).
- **Table columns:** `product_name` (string), `sku` (string), `category` (string), `units_sold`
  (number), `revenue` (currency), `cogs` (currency), `gross_profit` (currency), `share_percent`
  (percent of total item revenue).
- **Totals:** `units_sold` (number), `revenue`, `cogs`, `gross_profit` (currency).
- **Chart:** labels = top 10 products by revenue; series `Revenue` (product-level values in the chart).

#### `inventory`

- **Summary:** `total_products` (number), `stock_value` (currency), `in_stock` (number), `low_stock`
  (number), `out_of_stock` (number).
- **Table columns:** `product_name` (string), `sku` (string), `category` (string), `current_stock`
  (number), `low_stock_threshold` (number), `status` (string), `stock_value` (currency).
- **Totals:** `current_stock` (number), `stock_value` (currency).
- **Chart:** labels `["In stock", "Low stock", "Out of stock"]`; series `Products`.
- `range` echoes today's date for both `from` and `to`; `group_by` is `"day"`.

#### `monthly_comparison`

- **Summary:** `months` (number), `best_month` (text), `best_month_revenue` (currency),
  `total_revenue` (currency), `total_net_profit` (currency).
- **Table columns:** `month` (string `YYYY-MM`), `revenue` (currency), `cogs` (currency),
  `gross_profit` (currency), `expenses` (currency), `net_profit` (currency), `orders` (number),
  `net_margin` (percent).
- **Totals:** `revenue`, `cogs`, `gross_profit`, `expenses`, `net_profit` (currency); `orders`
  (number); `net_margin` (percent).
- **Chart:** labels = month labels (`"Jul 2026"`); series `Revenue`, `Expenses`, `Net Profit`.
- `months` counts calendar months ending with the current month (e.g. `months=6` → Jul 2026 … Dec 2026).
  `range.group_by` is `"month"`.

---

## 11. Authorization matrix (server-enforced)

The backend must apply this matrix on every request in addition to loading the caller's membership by
`(business_id, user_id)` with `status = 'active'`.

| Capability | Endpoints | Owner | Manager | Staff | Viewer |
| --- | --- | :-: | :-: | :-: | :-: |
| Dashboard overview | `GET …/dashboard/overview` | ✅ | ✅ | ✅ | ✅ |
| List products / categories; get product | `GET …/products`, `GET …/categories` | ✅ | ✅ | ✅ | ✅ |
| Create / update / delete product | `POST/PATCH/DELETE …/products…` | ✅ | ✅ | — | — |
| Create / update / delete category | `POST/PATCH/DELETE …/categories…` | ✅ | ✅ | — | — |
| List sales; get sale; invoice | `GET …/sales…` | ✅ | ✅ | ✅ | ✅ |
| Create sale; refund | `POST …/sales…` | ✅ | ✅ | ✅ | — |
| List / get expenses; summary; list expense categories | `GET …/expenses…`, `GET …/expense-categories` | ✅ | ✅ | — | ✅ |
| Create / update / delete expenses & expense categories | `POST/PATCH/DELETE …/expenses…`, `…/expense-categories…` | ✅ | ✅ | — | — |
| Inventory summary, stock levels, movements list | `GET …/inventory…` | ✅ | ✅ | ✅ | ✅ |
| Record stock movement | `POST …/inventory/movements` | ✅ | ✅ | ✅ | — |
| Data import (all endpoints) | `…/imports…` | ✅ | ✅ | — | — |
| Reports & exports | `GET …/reports…` | ✅ | ✅ | — | ✅ |
| AI assistant (all endpoints) | `…/assistant…` | ✅ | ✅ | ✅ | ✅ |
| Notifications (own inbox) | `…/notifications…` | ✅ | ✅ | ✅ | ✅ |
| View business profile | `GET /businesses/{id}` | ✅ | ✅ | ✅ | ✅ |
| View & update business settings | `PATCH /businesses/{id}` | ✅ | — | — | — |
| Members: list, invite, change role, remove | `…/members…` | ✅ | — | — | — |

A member without the required permission receives `403 FORBIDDEN`. A non-member (or a suspended /
invited membership) receives `404 NOT_FOUND` for every tenant endpoint.

---

## 12. Frontend mapping and conformance checklist

| Frontend service (`@/services`) | Methods → endpoints |
| --- | --- |
| `authService` | `login`, `register`, `forgotPassword`, `refresh`, `logout`, `getProfile` (`GET /auth/me`), `updateProfile` (`PATCH /auth/me`), `changePassword` |
| `businessService` | `listMine` (`GET /me/businesses`), `get`, `create`, `update`, `listMembers`, `inviteMember`, `updateMember`, `removeMember` |
| `dashboardService` | `getOverview` → `GET …/dashboard/overview` |
| `productService` | `list`, `get`, `create`, `update`, `remove` |
| `categoryService` | `list`, `create`, `update`, `remove` |
| `saleService` | `list`, `get`, `create`, `refund`, `getInvoice` |
| `expenseService` | `list`, `get`, `create`, `update`, `remove`, `summary`, `listCategories`, `createCategory`, `updateCategory`, `removeCategory` |
| `inventoryService` | `summary`, `listStock`, `listMovements`, `recordMovement` |
| `importService` | `upload`, `preview`, `validate`, `commit`, `listJobs`, `getJob` |
| `analyticsService` | `getSalesReport`, `getProfitLossReport`, `getExpenseReport`, `getProductPerformance`, `getInventoryReport`, `getMonthlyComparison`, `exportReport` |
| `assistantService` | `listConversations`, `getConversation`, `sendMessage`, `deleteConversation` |
| `notificationService` | `list`, `getBadge`, `markRead`, `markAllRead`, `remove` |

### Backend acceptance checklist

- [ ] Every endpoint above exists under `/api/v1` with the documented method and envelope.
- [ ] Access tokens are validated on every non-public endpoint; expired tokens return `TOKEN_EXPIRED`.
- [ ] Every tenant endpoint verifies an active membership and the role permission from §11.
- [ ] Cross-tenant IDs in bodies or nested paths are rejected (`404`), never silently accepted.
- [ ] List endpoints implement `page`, `page_size`, filters and `sort` exactly as documented; default `page_size = 20`, max `100`.
- [ ] All validation failures use `422 VALIDATION_ERROR` with field-level `details`.
- [ ] Money is serialised as 2-decimal strings; dates as `YYYY-MM-DD`; timestamps as UTC ISO-8601.
- [ ] Sale creation, refund, stock movements and import commit are transactional and idempotent against double submission (duplicate refund / commit → `409 INVALID_STATE`).
- [ ] Dashboard range validation rejects `from > to`, future `to`, spans > 366 days with `422`.
- [ ] Report documents contain every summary/column/series key listed in §10.2.
- [ ] Assistant responses set `metadata.source` and `data_as_of`; `"demo"` is never returned by the real API.
- [ ] CORS allows the frontend origin with the `Authorization` header; `Cache-Control: no-store` on API responses.

### Changing this contract

When a field or endpoint changes: update the TypeScript types (`frontend/src/types/`), the matching
`frontend/src/services/api/*.ts` call, `DATA_MODELS.md`, this document, and `DATABASE_DESIGN.md` (if
persistence is affected) in the same change set. Additive, optional changes are preferred.
