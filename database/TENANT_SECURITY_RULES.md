# BizMind AI — Tenant Security and Access Rules

| | |
| --- | --- |
| **Status** | Mandatory security rules for the Django REST backend and database access |
| **Scope** | Tenant isolation, membership resolution, role authorization, object-level ownership, sensitive data |
| **Companions** | [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md) · [`RELATIONSHIP_CONSTRAINTS.md`](./RELATIONSHIP_CONSTRAINTS.md) · [`CODEX_BACKEND_HANDOFF.md`](../docs/CODEX_BACKEND_HANDOFF.md) |

Security is enforced in layers. The database prevents cross-tenant references with composite foreign
keys, but it does **not** know who the caller is. The backend must perform every check in §3 on every
request. A missing `WHERE business_id = ...` is a tenant data breach even when all foreign keys are
valid.

---

## 1. Security objectives

1. A user can access only businesses where they hold an **active** membership.
2. Within a business, the role determines which operations are allowed; a non-member or
   invited/suspended member learns nothing about the tenant (`404`).
3. Every tenant-owned row can be reached only through its resolved `business_id`; a foreign id in a
   URL, body, nested path or filter behaves as not found.
4. Users can see only their own private assistant conversations and have independent notification
   read/dismiss state.
5. Secrets (passwords, refresh/reset/invitation tokens, file storage keys, raw provider credentials) are
   never returned, logged or stored in plaintext.
6. No frontend input is trusted for identity, tenant, role, totals, stock or timestamps.

---

## 2. Data ownership model

| Class | Tables | Ownership rule |
| --- | --- | --- |
| Platform identity | `users`, `refresh_tokens`, `password_reset_tokens` | Global user account; not reachable through tenant URLs. Only `/auth/*` and `/me/businesses` use them |
| Tenant root | `businesses` | The tenant boundary; URL `business_id` identifies it |
| Tenant shared | `business_members`, `document_sequences`, `categories`, `products`, `sales`, `sale_items`, `expense_categories`, `expenses`, `stock_movements`, `import_jobs`, `notifications` (targeted or broadcast), `audit_logs` | Every row has `business_id`; access requires active membership plus the role permission for the operation |
| Tenant private per user | `notification_receipts`, `assistant_conversations`, `assistant_messages` | Also scoped to one user. Receipts are always the caller's; an assistant conversation is visible only when `assistant_conversations.user_id = caller.id` |
| Derived | `v_product_stock_status` | Security inherited from `products`; every query filters by `business_id` |

`business_id` on a row is **ownership data**, never a client-selectable option. For nested resources
(products in a category, sale items in a sale, messages in a conversation) the parent id is resolved
within the same `business_id` first; otherwise return `404`.

---

## 3. Mandatory request authorization pipeline

Apply this pipeline to every non-public endpoint. Order matters for consistent status codes.

### Step 1 — Authenticate (all protected endpoints)

- Require `Authorization: Bearer <access_token>`.
- Verify signature, `exp`, `type = "access"` and `sub`. Missing/malformed/expired/revoked → `401`
  (`UNAUTHENTICATED` or `TOKEN_EXPIRED` per contract).
- Load the user by `sub`. Missing or `is_active = 0` → `403 ACCOUNT_DISABLED` (never authenticate a
  disabled account).
- The access token carries **no tenant role**. Claims are `sub`, `exp`, `iat`, `jti`, `type` and the
  internal `sid` (refresh-token family id used by logout). Do not add role/permission claims that could
  become stale.

### Step 2 — Resolve tenant for tenant endpoints

- Paths are nested under `/api/v1/businesses/{business_id}/...`.
- Invalid UUID syntax in the path → `404 NOT_FOUND` (not `422`).
- Resolve the membership with a single query:

```sql
SELECT id, role, status, is_default
  FROM business_members
 WHERE business_id = :path_business_id
   AND user_id     = :authed_user_id
   AND status      = 'active';
```

- No row (non-member, invited, suspended, business missing) → `404 NOT_FOUND`. Do not reveal whether
  the business exists.
- `businesses.is_active = 0` (if ever set) must deny access like a missing business; the internal flag
  is not exposed in v1.
- Never accept `business_id` from the request body, query string, header or token as authority. If a
  request body contains a `business_id`, do not use it for authorization; the contract's request
  schemas do not include it (unknown fields are rejected with `422 VALIDATION_ERROR`).

### Step 3 — Check role permission

- Check the resolved role against the capability requested (§4). Insufficient role → `403 FORBIDDEN`.
- This happens **after** membership resolution: an active `viewer` calling an owner-only endpoint gets
  `403`; a non-member gets `404` even for owner-only endpoints.
- Role changes take effect on the next request because the role is read from the database every time.

### Step 4 — Scope the object query

- Every SELECT/UPDATE/DELETE for a tenant resource includes `business_id = :resolved_business_id` and,
  where relevant, the parent id. Example: product update is
  `WHERE id = :product_id AND business_id = :b`, never `WHERE id = :product_id` followed by a check.
- A nested id (for example `category_id` in a product payload, `product_id` in a sale line) is resolved
  in the same tenant before use. Missing/foreign id → `404 NOT_FOUND` for direct references, or a field
  error in `422 VALIDATION_ERROR` if the contract defines it as a validation error. No silent fallback.
- Rows hidden by lifecycle (`is_active = 0` for products when deactivation is exposed) return `404` for
  direct access if the contract says "soft-inactive → NOT_FOUND". **PENDING DECISION API-04.**

### Step 5 — Enforce ownership where the FK is not enough

| Resource | Additional predicate |
| --- | --- |
| Notification receipt / mark-read / dismiss | Notice must satisfy `business_id = :b AND (user_id = :caller OR user_id IS NULL)` and not be dismissed for that caller |
| Notification list and badge | Return only notices visible to caller; exclude those with a receipt `dismissed_at IS NOT NULL` |
| Assistant conversation get/delete/send | `assistant_conversations.id = :id AND business_id = :b AND user_id = :caller`; never allow another member's conversation even if the caller is an owner |
| Assistant message | Parent conversation must pass the previous predicate; never look up a conversation by id alone |
| Audit logs (future read API) | Owner-only and tenant-scoped; endpoint is **PENDING DECISION DB-02** |
| Imported file preview | Job must belong to `:b`; file object fetched by the job's private `storage_key`; key never returned |

### Step 6 — Write-side rules

- Derive `business_id`, `created_by`, `actor_user_id`, `user_id`, totals, status, reference ids and
  timestamps server-side from context and validated data.
- Reject attempts to set server-controlled fields (`current_stock` via product PATCH, `status` on sale
  create, assistant `provider` metadata from request, etc.) with `422`.
- Use transactions and row locks for stock, sales, refunds, membership/owner changes and import commit
  as listed in [`DATABASE_ARCHITECTURE.md`](./DATABASE_ARCHITECTURE.md) §6.
- Map constraint violations to safe `409` codes; never return Oracle error text, SQL or tracebacks.

---

## 4. Roles and permissions

### 4.1 Role definitions

| Role | Summary |
| --- | --- |
| `owner` | Full access including settings and members. At least one active owner always exists |
| `manager` | Day-to-day operations, catalogue, expenses, imports, reports, assistant; no settings or members |
| `staff` | Sales, stock movements, product/sales/inventory read, assistant; no expenses, imports, reports, settings or members |
| `viewer` | Read-only dashboards, products, sales, expenses, inventory, reports, assistant; no writes, imports, settings or members |

### 4.2 Backend permission identifiers

Use the same identifiers the frontend uses for UI visibility (defined in
`frontend/src/config/permissions.ts`) as server-side capability names. The UI matrix is **not** an
authorization boundary; the server owns the checks.

| Permission identifier | Owner | Manager | Staff | Viewer |
| --- | :-: | :-: | :-: | :-: |
| `dashboard:view` | ✅ | ✅ | ✅ | ✅ |
| `products:view` | ✅ | ✅ | ✅ | ✅ |
| `products:manage` | ✅ | ✅ | — | — |
| `categories:manage` | ✅ | ✅ | — | — |
| `sales:view` | ✅ | ✅ | ✅ | ✅ |
| `sales:manage` | ✅ | ✅ | ✅ | — |
| `expenses:view` | ✅ | ✅ | — | ✅ |
| `expenses:manage` | ✅ | ✅ | — | — |
| `inventory:view` | ✅ | ✅ | ✅ | ✅ |
| `inventory:manage` | ✅ | ✅ | ✅ | — |
| `imports:manage` | ✅ | ✅ | — | — |
| `analytics:view` | ✅ | ✅ | — | ✅ |
| `assistant:use` | ✅ | ✅ | ✅ | ✅ |
| `notifications:view` | ✅ | ✅ | ✅ | ✅ |
| `settings:view` | ✅ | — | — | — |
| `settings:manage` | ✅ | — | — | — |
| `members:manage` | ✅ | — | — | — |

`GET /businesses/{id}` requires any active member (not a separate permission). `GET /members` requires
`settings:view` (Owner), matching `API_CONTRACT.md §7`. Reports/exports require `analytics:view`.

### 4.3 Endpoint-to-capability mapping

| Endpoint group | Method(s) | Required capability |
| --- | --- | --- |
| `/auth/*` (public: register, login, refresh, forgot-password) | POST | none (rate-limited) |
| `/auth/logout`, `/auth/me`, `/auth/change-password` | POST/GET/PATCH | authenticated user |
| `/me/businesses` | GET | authenticated user (returns own active memberships) |
| `/businesses` | POST | authenticated user (creates owner membership) |
| `/businesses/{id}` | GET | any active member |
| `/businesses/{id}` | PATCH | `settings:manage` (Owner) |
| `/businesses/{id}/members` | GET | `settings:view` (Owner) |
| `/businesses/{id}/members...` | POST/PATCH/DELETE | `members:manage` (Owner) |
| `/businesses/{id}/dashboard/overview` | GET | `dashboard:view` |
| `/businesses/{id}/products...` | GET | `products:view` |
| `/businesses/{id}/products...` | POST/PATCH/DELETE | `products:manage` |
| `/businesses/{id}/categories...` | GET | `products:view` |
| `/businesses/{id}/categories...` | POST/PATCH/DELETE | `categories:manage` |
| `/businesses/{id}/sales...` | GET | `sales:view` |
| `/businesses/{id}/sales...` | POST, refund | `sales:manage` |
| `/businesses/{id}/expenses...` | GET | `expenses:view` |
| `/businesses/{id}/expenses...` | POST/PATCH/DELETE | `expenses:manage` |
| `/businesses/{id}/expense-categories...` | GET | `expenses:view` |
| `/businesses/{id}/expense-categories...` | POST/PATCH/DELETE | `expenses:manage` |
| `/businesses/{id}/inventory...` | GET | `inventory:view` |
| `/businesses/{id}/inventory/movements` | POST | `inventory:manage` |
| `/businesses/{id}/imports...` | all | `imports:manage` |
| `/businesses/{id}/reports...` | GET/export | `analytics:view` |
| `/businesses/{id}/assistant...` | all | `assistant:use` (plus per-user ownership) |
| `/businesses/{id}/notifications...` | all | `notifications:view` (own inbox only) |

The authoritative capability table is `API_CONTRACT.md §11`; if it and this table diverge, stop and
raise the conflict rather than guessing.

### 4.4 Owner invariants

- `POST /businesses` creates the business and the caller's active `owner` membership in one transaction;
  the first active membership gets `is_default = 1`.
- Changing roles via `PATCH /members/{id}` must reject setting `owner` through the API
  (`422 VALIDATION_ERROR`; `MemberUpdatePayload.role` excludes `owner`), and reject edits to an owner
  row (`409 INVALID_STATE`).
- Removing/demoting/suspending the last active owner is rejected with `409 LAST_OWNER` under row locks.
- `owner` cannot be invited (`422`); invitations allow `manager`, `staff`, `viewer`.

---

## 5. Authentication and session rules

| Area | Rule |
| --- | --- |
| Passwords | Hash with Django's configured hasher (Argon2id preferred, PBKDF2 fallback). Minimum length and breach checks are application validation, never stored hints. Never log passwords |
| Access token | Short-lived JWT (proposed 15 min). Contains user id and internal `sid` only. Validate signature and expiry |
| Refresh token | Opaque high-entropy random string; store only SHA-256 hex in `refresh_tokens.token_hash`. 30-day proposed lifetime. Rotate on every refresh |
| Rotation | Lock token row; valid unused/unrevoked token → mark used + `revoked_reason='rotated'`, insert new token in same `family_id` with `parent_token_id` and `generation + 1`. New access token has `sid = family_id` |
| Reuse detection | Presenting an already used/revoked/unknown token → `401 INVALID_TOKEN`; if the row exists and was used/revoked, revoke every non-revoked token in that family with reason `reuse` |
| Logout | Revoke every non-revoked row in the family named by the access token's `sid` with reason `logout`. If `sid` is absent/invalid, reject `401`; do not revoke all sessions for the user |
| Password change | Verify current password (`422 INVALID_CURRENT_PASSWORD` on mismatch); update hash; revoke all **other** refresh-token families for the user (keep the caller's current family named by the access token's `sid`, matching `API_CONTRACT.md §6.6`); return `200` |
| Forgot password | Always return the same neutral success message whether the email exists. Store a hashed single-use reset token with short expiry. Completion endpoints are **PENDING DECISION API-06** |
| Login failures | Same error/message for unknown email and wrong password (`401 INVALID_CREDENTIALS`); apply rate limiting (proposed 5 per email+IP per 15 minutes → `429 RATE_LIMITED`) |
| Email | Store trimmed lower-case; case-insensitive unique index is the final guard. Registration duplicate → `409 EMAIL_ALREADY_EXISTS` without disclosing more than the contract requires |
| Invitations | Store only SHA-256 of the invitation token; never store or log raw token. Acceptance requires matching email, unexpired hash, invited status. Endpoints/TTL/delivery **PENDING DECISION API-02** |
| Token cleanup | Scheduled job deletes expired/revoked tokens after a safe grace period; it must never delete rows still needed for family reuse detection before expiry |

Internal `sid` claim: `refresh_tokens.family_id` is a UUID (the root token's `id`). Including it in the
access token is the only schema-level addition needed to support logout by current session; it does not
change any API response shape.

---

## 6. Sensitive data handling

| Data | Handling |
| --- | --- |
| `users.password_hash` | Never serialized, never logged, excluded from admin lists |
| `refresh_tokens.token_hash`, `password_reset_tokens.token_hash`, `business_members.invite_token_hash` | Never returned by any endpoint or log; only compared by hash |
| `import_jobs.storage_key` | Private storage key; never returned in `ImportJob`, never logged in error responses; access mediated by authenticated job lookup |
| `import_jobs.column_mapping`, `validation_result` | Tenant-private business data; return only to callers with `imports:manage` and valid job scope |
| `assistant_messages.content` | Private to conversation owner; never included in logs/analytics; provider calls should redact secrets |
| `audit_logs.changes` | Append-only, may contain before/after business values; never store passwords/tokens; read API restricted pending DB-02 |
| `businesses.logo_url`, `users.avatar_url` | Public-ish URLs but still require authenticated access through the API; validate allowed schemes/hosts to reduce injection risk |
| Object storage | Uploads are private (not public buckets). Use server-generated keys; validate file type/size; never trust client MIME/filename; file name stored for display only |
| Logs and errors | Use `meta.request_id`; never include SQL, stack traces, tokens, file paths or cross-tenant ids in error messages |

---

## 7. Module-by-module tenant checks

### 7.1 Business and members

- `GET /me/businesses`: filter `user_id = caller AND status = 'active'`, join business, order
  `is_default DESC, created_at ASC`. Do not return suspended/invited memberships.
- `POST /businesses`: ignore any provided owner/id; caller becomes owner.
- `PATCH /businesses/{id}`: Owner only; validate currency/timezone/prefix enums and lengths.
  Changing settings never rewrites historical sale/expense amounts.
- Members endpoints: Owner only; resolve target member with `WHERE id = :member_id AND business_id = :b`.
  A member id from another business returns `404`. Email invite checks existing user/active membership
  to return `EMAIL_ALREADY_EXISTS` / `ALREADY_MEMBER` without leaking across tenants.

### 7.2 Products and categories

- Product queries always filter `business_id = :b`; category joins include the same tenant (the
  composite FK guarantees stored data, but the query must still scope).
- Category delete updates products with both `business_id` and `category_id` predicates; never a bare
  category id.
- Product delete checks sale history in the same tenant; `fk_sitem_product` is the backstop.
- Inventory values, prices and stock come from the database row; client-supplied values never set
  `current_stock` directly.

### 7.3 Sales

- All line products must be loaded with `WHERE business_id = :b AND id IN (...)`; a foreign/missing
  product fails validation as `404`/`422` per contract, never silently uses another tenant's price/cost.
- Invoice numbers come from `document_sequences` for the resolved business; never from client input.
- Refund lookup scopes sale by `id AND business_id`; stock restore locks the sale's products in the same
  tenant. Duplicate refunds return `409 INVALID_STATE`.

### 7.4 Expenses

- `category_id` is validated by a tenant-scoped lookup and protected by `fk_expenses_category`.
- Expense list/summary/report filters always include `business_id`.

### 7.5 Inventory

- Product lock/read includes `business_id`; movement insert uses that business and product.
- Polymorphic `reference_id` is resolved with a tenant-scoped query (`sales` or `import_jobs`) before
  insert; never accept a reference id without checking ownership.
- Date filters convert business-local dates to UTC bounds using the business timezone; do not rely on
  the database session timezone.

### 7.6 Imports

- Upload job is owned by the resolved tenant and caller id as `created_by`. All job lookups include
  `id AND business_id`.
- Mapping/preview/validate/commit never trust target rows from the client; parse the stored file,
  re-validate server-side and write target rows with the resolved `business_id`.
- Commit locks the job row; a second commit returns `409 INVALID_STATE`. Cross-tenant SKU/name checks
  happen only inside the job's tenant.
- Rate/size limits (10 MB, 5,000 rows) enforced before reading the whole file into memory; reject
  unsupported file types with `415` and oversize with `413`.

### 7.7 Dashboard, reports, exports

- All aggregate queries start from `business_id = :b`; date ranges use business-local dates and
  validated max span (366 days, `from <= to`, `to` not in future).
- Export artefacts are generated on demand in memory/streamed or uploaded ephemerally; no persisted
  report table exists. Signed URL expiry is short and never grants tenant access without the signed
  token; the API never accepts a client-supplied file path.

### 7.8 Assistant

- Conversation list filters `business_id = :b AND user_id = :caller`.
- Get/delete/send first resolve the conversation with both predicates; if a conversation id belongs to
  another member of the same business, return `404 NOT_FOUND` (not `403`, to avoid confirming it).
- The assistant's data queries (business metrics, product lookups) must also be scoped to the resolved
  business. Never let the model or client choose `business_id`.
- Provider metadata (`source`, `provider`, `model`, `intent`, `data_as_of`) is server-set. Never return
  `"demo"` from the real API.

### 7.9 Notifications

- List/badge filter by `business_id = :b`, visibility predicate, and exclude dismissed receipts for the
  caller.
- Mark-read/dismiss visibility must be checked before inserting/updating a receipt; a receipt for a
  foreign notification must not be possible even if someone guesses UUIDs.
- Broadcast read/dismiss affects only the caller's receipt. Deleting a targeted notification deletes
  only that notification in the tenant; the composite FK on `(business_id, user_id)` guarantees no
  other user's notice is affected.

### 7.10 Audit (future reads)

- Only Owner can read audit logs, tenant-scoped, when/if **DB-02** approves an endpoint. Logs must not
  include secrets.

---

## 8. Database-level tenant guarantees

Included in the schema (see [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md) and
[`RELATIONSHIP_CONSTRAINTS.md`](./RELATIONSHIP_CONSTRAINTS.md)):

- `business_id NOT NULL` on every tenant-owned table.
- Direct FK `business_id → businesses(id)` on tenant tables that are not already covered by composite
  tenant FKs (`sale_items`, `notification_receipts`, `assistant_messages` are covered by their
  composite parents).
- Composite tenant FKs on all parent-child links inside a tenant, backed by composite unique keys.
- Composite membership FKs for notification recipients, receipts and assistant conversation owners.
- Cross-row totals/stock/owner invariants enforced in service transactions with row locks, plus checks
  and unique indexes where a single row or key can express them.

**Not implemented in v1:** Oracle Virtual Private Database / Row Level Security policies, database
users per tenant, or separate schemas per tenant. The architecture is shared-schema with a tenant key;
application scoping + composite FKs are the approved model. If a future threat model requires VPD,
adding policies is a schema/ops change that must be documented in the changelog and backend handoff.

---

## 9. Required cross-tenant tests

These must exist in the backend test suite before calling multi-tenant support complete:

1. User A (tenant A owner) requests tenant B resources with valid UUIDs for B's products, categories,
   sales, expenses, expense categories, stock movements, import jobs, notifications, conversations and
   members → all `404`; no row data or existence hints.
2. User A passes tenant B's `product_id` inside a tenant A sale payload → rejected (`404`/`422`), no
   cross-tenant stock deduction, no sale row.
3. User A passes tenant B's `category_id` on product create/update and expense create/update → rejected;
   composite FK backstop verified with raw SQL test if practical.
4. User A targets tenant B's `notification_id` in mark-read/delete → `404`; tenant B's notices unchanged.
5. User A tries to read/delete/send to tenant B's conversation or another tenant-A member's conversation
   → `404`; messages unchanged.
6. Invited/suspended user calls tenant endpoints → `404`; role change to active allows access next
   request and role demotion revokes access/returns `403` or `404` as applicable on the next request.
7. Viewer/staff/manager call endpoints outside their permission matrix → `403` (not `404`, because
   they are active members) while non-members get `404`.
8. Last owner cannot be removed/demoted; concurrent attempts serialize and only one succeeds.
9. Cross-tenant joins for reports/dashboard never include another tenant (seed two tenants with
   overlapping dates and assert isolated totals).
10. Forged body `business_id`/`created_by`/`user_id` fields cannot redirect writes; server ignores/
    rejects them.

---

## 10. PENDING DECISIONS affecting security/API

| ID | Item | Security-relevant impact |
| --- | --- | --- |
| **DB-02** | Audit coverage, retention, read endpoint | Who can read audit history and for how long; not exposed until decided |
| **API-01** | `BusinessMember.user` for invited rows | Avoid leaking placeholder/fake user ids; contract change may be needed |
| **API-02** | Invitation acceptance, email delivery, TTL | Token handling, account-enumeration and expiry rules |
| **API-03** | Suspend/reactivate member | A suspended member must be denied like a non-member (`404`) until reactivated |
| **API-04** | Product deactivate/reactivate | Whether inactive products are hidden on direct access (`404`) and excluded from sales |
| **API-05** | Business deactivate/delete/ownership transfer | Tenant suspension and controlled purge are privileged operations; no endpoint exists yet |
| **API-06** | Password-reset completion / email verification | Token single-use, expiry and session revocation on reset |
| **API-07** | Low-stock day boundary | Throttling must follow business timezone to avoid mis-timed notifications |
