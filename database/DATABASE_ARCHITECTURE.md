# BizMind AI — Database Architecture

| | |
| --- | --- |
| **Status** | Final database design baseline for backend implementation |
| **Target engine** | Oracle Database 26ai Free locally (`FREEPDB1`); Oracle Autonomous Database in production |
| **Schema owner** | `BIZMIND_USER` (application tables and views) |
| **Domain objects** | 19 tables + 1 view (`v_product_stock_status`). Django framework tables are separate and excluded from this count |
| **Role** | Design reference for the approved Django schema and Oracle constraints |
| **Schema authority** | Django models and Django migrations are the sole authority for application schema changes. ERD/table/SQL documents describe that design and never override migration state |

Related: [`RELATIONSHIP_CONSTRAINTS.md`](./RELATIONSHIP_CONSTRAINTS.md) · [`TENANT_SECURITY_RULES.md`](./TENANT_SECURITY_RULES.md) · [`INDEXING_STRATEGY.md`](./INDEXING_STRATEGY.md) · [`ORACLE_SETUP.md`](./ORACLE_SETUP.md) · [`CODEX_BACKEND_HANDOFF.md`](../docs/CODEX_BACKEND_HANDOFF.md)

---

## 1. Purpose and scope

BizMind AI is a multi-tenant SaaS workspace. A **business** is the tenant boundary. Every operational
row carries `business_id`; global identity rows (`users`, token tables) do not. The database supports:

- multiple businesses per user and multiple members per business with roles `owner`, `manager`,
  `staff`, `viewer`;
- products and categories, sales and refunded sales with immutable line-item snapshots;
- an append-only stock ledger plus a maintained `products.current_stock` balance;
- expense categories and expenses;
- CSV/XLSX import jobs with mapping, validation and commit state;
- per-user and broadcast notifications with independent read state;
- private AI assistant conversations and messages;
- tenant audit events for privileged/sensitive operations;
- server-side dashboard and report calculations from transactional data (no pre-aggregated tables).

All amounts are stored in the business's currency without a currency column on each transaction. Changing
`businesses.currency` changes presentation of future responses and never converts historical amounts.

### 1.1 Explicitly out of the v1 schema

- Billing/subscription plans and payment records: **PENDING DECISION DB-01** (see §9). The Pricing page
  is indicative copy and `PROJECT_SPEC.md §7.14` says subscriptions are future scope.
- Stored report/dashboard artefacts. Reports and exports are generated on demand; signed URLs are
  ephemeral and never persisted.
- A separate invitation table. Invitations live on `business_members` as `status = 'invited'` rows.
- Session table. Refresh-token families live in `refresh_tokens`.
- Oracle VPD/RLS policies. Tenant isolation is enforced by composite constraints plus application
  membership checks (see [`TENANT_SECURITY_RULES.md`](./TENANT_SECURITY_RULES.md)).

---

## 2. Schema inventory

| Group | Table / view | Rows represent | Tenant-owned? |
| --- | --- | --- | --- |
| Identity | `users` | A global person account | No — platform identity |
| Identity | `refresh_tokens` | One refresh token in a rotation family | No — scoped by `user_id` |
| Identity | `password_reset_tokens` | A single-use password-reset token | No — scoped by `user_id` |
| Tenancy | `businesses` | A tenant / workspace | Root tenant |
| Tenancy | `business_members` | Membership, including pending invitations | Yes (`business_id`) |
| Numbering | `document_sequences` | Last allocated invoice number per business | Yes (`business_id`) |
| Catalogue | `categories` | Product category | Yes (`business_id`) |
| Catalogue | `products` | Product, selling/purchase prices, stock balance | Yes (`business_id`) |
| Sales | `sales` | Sale header, totals, status | Yes (`business_id`) |
| Sales | `sale_items` | Immutable product snapshot per sale line | Yes (`business_id`) |
| Expenses | `expense_categories` | Expense category | Yes (`business_id`) |
| Expenses | `expenses` | Expense record | Yes (`business_id`) |
| Inventory | `stock_movements` | Append-only stock ledger entry | Yes (`business_id`) |
| Import | `import_jobs` | Upload, mapping, validation and commit state | Yes (`business_id`) |
| Notifications | `notifications` | Notice for one member (`user_id`) or all members (`user_id IS NULL`) | Yes (`business_id`) |
| Notifications | `notification_receipts` | Per-user read/dismiss state for a notice | Yes (`business_id`) |
| Assistant | `assistant_conversations` | Private conversation owned by one member | Yes (`business_id`) |
| Assistant | `assistant_messages` | Message in a conversation, with provenance metadata | Yes (`business_id`) |
| Audit | `audit_logs` | Append-only tenant audit event | Yes (`business_id`) |
| Read model | `v_product_stock_status` | Products with derived `stock_status` and `stock_value` | View over `products` |

`notification_receipts` is the only table added beyond the original 17-table draft; `audit_logs` is the
second addition. See [`DATABASE_CHANGELOG.md`](../docs/DATABASE_CHANGELOG.md) for the full change list.

### 2.1 Django framework tables (not part of the 19)

Django creates its own infrastructure tables in the same schema. Recommended minimal installation:
`django.contrib.contenttypes` and `django.contrib.auth` are needed by DRF/SimpleJWT; avoid
`django.contrib.admin` and `django.contrib.sessions`. Expect at least `django_migrations`,
`django_content_type`, `auth_permission`, `auth_group`, `auth_group_permissions`; if the custom user
model uses `PermissionsMixin`, its two M2M tables also exist. These are framework-managed, never
referenced by BizMind APIs, and must not be counted as product tables or modified by hand.

---

## 3. Module architecture

### 3.1 Identity and sessions

- `users` stores account identity (`password_hash`, never plaintext), profile and activity flags.
  Emails are stored trimmed and lower-cased; `ux_users_email` on `LOWER(email)` enforces uniqueness.
- `refresh_tokens` is one rotating family per login session. The root token's `id` is the
  `family_id` for the whole family. Each rotation inserts a child (`parent_token_id`, `generation + 1`),
  marks the old row `used_at`/`revoked_at` with reason `rotated`, and keeps the same `family_id`.
  Reuse of an already-used or revoked token revokes the entire family with reason `reuse`. Logout
  revokes the family identified by the access token's internal `sid` claim (see §5.3).
- `password_reset_tokens` stores only the SHA-256 hash of a single-use token. Completion marks
  `used_at`; `change-password` and reset completion revoke relevant families.

### 3.2 Tenancy and membership

- `businesses` is the tenant root. `business_members` is both the membership table and the invitation
  table:
  - active/suspended membership: `user_id` is NOT NULL; invitation fields are NULL;
  - pending invitation: `user_id` is NULL, `invited_email` + `invite_token_hash` + `invite_expires_at`
    are NOT NULL, `role` is never `owner`, and `is_default = 0`.
- On acceptance, the pending row is updated in one transaction: attach `user_id`, set
  `status = 'active'`, set `accepted_at`, and clear invitation fields. This avoids creating placeholder
  `users` rows and lets the same row become the real membership.
- `uq_bm_business_user (business_id, user_id)` prevents duplicate memberships; multiple NULL `user_id`
  invitations are allowed by Oracle unique semantics. `ux_bm_pending_email` prevents two pending
  invitations for the same email in one business. `ux_bm_default` enforces at most one default active
  business per user.
- At least one **active owner** per business is an application invariant, checked inside the
  transaction that changes/removes ownership rows using row locks. It is not expressible as a simple
  CHECK constraint.
- Invitation token lifetime and acceptance endpoints are **PENDING DECISION API-02**; the table stores
  hash and expiry regardless of the endpoint shape chosen.

### 3.3 Numbering and catalogue

- `document_sequences` has one row per `(business_id, doc_type)`. Sale creation locks that row with
  `SELECT ... FOR UPDATE`, increments `last_number`, and formats
  `{invoice_prefix}-{YYYYMM}-{zero-padded sequence}`. `uq_sales_invoice` is the final uniqueness guard.
- `categories` and `products` are tenant-scoped. Category names are unique case-insensitively per
  business. Product SKUs are unique case-insensitively per business.
- `products.current_stock` is a maintained balance, not a computed sum. `stock_movements` is the audit
  trail. A newly created product with `current_stock > 0` gets an `opening` movement in the same
  transaction; PATCH requests cannot change stock directly.
- `products.category_id` uses the composite FK `(category_id, business_id) -> categories(id, business_id)`.
  Deleting a category is an application transaction: first set `category_id = NULL` for that business
  and category, then delete the category. The FK deliberately does not use `ON DELETE SET NULL`,
  because a composite `SET NULL` would try to null `business_id` as well.

### 3.4 Sales and inventory

- `sales` stores computed header totals; `sale_items` stores `product_name`, `sku`, `unit_price` and
  `unit_cost` snapshots. `line_total = quantity * unit_price`; `net_amount = total_amount - discount`.
  `total_amount = Σ line_total` is a cross-row invariant enforced by the sale transaction.
- Completed sales deduct stock by writing one `sale` movement per line and decrementing
  `products.current_stock` in the same transaction. Pending sales do not touch stock. Refund (only
  `completed -> refunded`, once) writes `return` movements and restores stock.
- `sale_items -> sales` is composite with `ON DELETE CASCADE`; `sale_items -> products` is composite
  without cascade, so a product with any sale history cannot be hard-deleted (application maps this to
  `409 PRODUCT_IN_USE`).
- `stock_movements` is append-only for the application. `adjustment` carries a signed non-zero delta;
  every other type carries a positive quantity. The enhanced `ck_stkmov_ref` allows
  `manual` with no reference id, `sale`/`return` with a sale id, `import` with an import job id, and
  empty references for opening/system entries. Stock movements reference sales/import jobs
  polymorphically, so those pairs are validated in the service layer rather than by a foreign key.
- `v_product_stock_status` derives `stock_status` (`out_of_stock`, `low_stock`, `in_stock`) and
  `stock_value`.

### 3.5 Expenses

- `expense_categories` are tenant-scoped and case-insensitively unique per business.
- `expenses.category_id` uses composite FK `(category_id, business_id) -> expense_categories(id, business_id)`.
  Category deletion is blocked with `409 CATEGORY_IN_USE` while any expense references it (no cascade,
  no nulling).
- `expenses.amount > 0`; `expense_date` is a business-local calendar date stored as `DATE` at midnight.

### 3.6 Imports

- A job stores upload metadata and `storage_key` (private object-storage key, never returned by the
  API), plus JSON documents:
  - `column_mapping`: `ImportColumnMapping` (system field → uploaded header or `null`);
  - `validation_result`: the persisted validation response shape
    `{status, summary, issues, duplicates, rows}` with rows capped per contract.
- Preview (`columns`, up to 10 `sample_rows`) is parsed from the stored file on each preview request;
  it is not persisted separately. File retention is an operational policy (proposed 30 days) and must
  outlive pending review jobs.
- Commit always operates on a `validated` job, locks the job row, re-validates against the submitted
  mapping, and writes target rows in the same transaction as the final count/status update. A
  `completed` job cannot be committed again. Counts are non-negative checks; the exact sum relation
  between imported/skipped/failed rows and valid/duplicate rows is transactional application logic.

### 3.7 Notifications

- `notifications.user_id` NULL means a broadcast visible to every active member; non-NULL means one
  recipient. Targeted rows use composite FK `(business_id, user_id) -> business_members(business_id, user_id)`
  so a notification cannot target a user who has no membership in that tenant; removing the membership
  cascades those notifications.
- Read/dismiss state is per user in `notification_receipts`, not in `notifications`. A receipt is
  unique per `(notification_id, user_id)` and is created on first read or dismiss. A notification is
  unread for a caller when no receipt with `read_at` exists; `dismissed_at` hides it from that caller's
  list/badge only.
- API `is_read` and `read_at` are projected from the caller's receipt. This resolves broadcasts:
  marking a broadcast read affects only the caller. Deleting a targeted notification deletes the row;
  deleting a broadcast writes a dismissed receipt for the caller rather than removing the row for
  everyone.
- Low-stock throttling uses `dedupe_key` (recommended format
  `low_stock:{product_id}:{YYYY-MM-DD}` in the business timezone, similarly for `out_of_stock`).
  `ux_notif_dedupe (business_id, user_id, dedupe_key)` prevents duplicate targeted rows per recipient
  per day; broadcast rows have NULL `user_id` and are not deduplicated by this index.

### 3.8 AI assistant

- Conversations are private to `(business_id, user_id)` and require that membership to exist
  (composite FK to `business_members` with cascade on membership removal).
- Messages are ordered by `created_at` within a conversation; `source`, `provider`, `model`, `intent`
  and `data_as_of` are flattened metadata columns. `suggested_follow_ups` is a per-response computed
  value and is **not persisted**; it is not returned by conversation detail.
- `assistant_messages -> assistant_conversations` is composite with `ON DELETE CASCADE`.

### 3.9 Audit

- `audit_logs` is append-only and tenant-scoped. It records sensitive actions (settings changes, member
  invitations/role changes/removals, product/category deletion, refunds, import commits, later billing
  actions). `changes` is a JSON diff/document. `actor_user_id` is SET NULL on user deletion so history
  survives. Full event coverage, retention period and any read API/admin surface are **PENDING DECISION
  DB-02**; the table shape is fixed now so M8 does not need a redesign.

---

## 4. Conventions

| Topic | Rule |
| --- | --- |
| Tables | Plural `snake_case`; all names ≤ 30 characters |
| Primary keys | `id VARCHAR2(36)` NOT NULL; UUID v4 generated by the application |
| Tenant key | `business_id VARCHAR2(36)` NOT NULL on every tenant-owned table |
| Money | `NUMBER(12,2)`; API serialises as fixed 2-decimal strings |
| Quantities | `NUMBER(12,0)`; non-negative unless a signed `adjustment` movement |
| Calendar dates | `DATE` at midnight with `CHECK (col = TRUNC(col))`; business-local dates (`sale_date`, `expense_date`) |
| Timestamps | `TIMESTAMP WITH TIME ZONE`; API serialises UTC ISO-8601 (`Z`) |
| Booleans | `NUMBER(1)` with `IN (0,1)` checks; API serialises JSON booleans |
| Enumerations | `VARCHAR2(n)` with named CHECK constraints; values match frontend unions |
| JSON | `CLOB` with `CHECK (col IS JSON)`; never a bare string for structured data |
| Identifier names | Prefix `pk_`, `fk_`, `uq_`, `ck_`, `ix_`, `ux_`, `trg_`, `v_`; all ≤ 30 characters |
| Text lengths | `VARCHAR2(n CHAR)` for user-entered text; codes in bytes |
| Timestamps maintained | `created_at DEFAULT SYSTIMESTAMP`; `updated_at` set by application and `BEFORE UPDATE` trigger |
| Case-insensitive uniqueness | Function-based unique indexes on `LOWER(name)`, `UPPER(sku)`, `LOWER(email)` |
| Migrations | Django migrations own schema changes; Oracle-specific objects via reviewed `RunSQL` migrations |
| Deletion | No raw cascade from `businesses`; controlled application purge in dependency order (see `RELATIONSHIP_CONSTRAINTS.md`) |

All constraint/index names stay within Oracle's legacy 30-byte limit even though Oracle 26ai supports
longer identifiers. This keeps names readable and portable.

---

## 5. Key design decisions

| ID | Decision | Why |
| --- | --- | --- |
| D-01 | UUID stored as `VARCHAR2(36)` | Readable exports/seeds, direct API mapping, no RAW conversion ambiguity |
| D-02 | Composite tenant-safe FKs for every parent-child relationship inside a tenant | Stops cross-tenant references at the database boundary, not only in services |
| D-03 | Composite unique keys `UNIQUE (id, business_id)` on referenced tenant parents | Required target for the composite FKs; also documents tenant ownership in constraints |
| D-04 | No `ON DELETE CASCADE` from `businesses`; controlled purge | Avoids accidental/multi-path cascades and lets the service enforce last-owner/audit rules; see `RELATIONSHIP_CONSTRAINTS.md §6` |
| D-05 | Invitations stored on `business_members` with nullable `user_id` | Supports invite-by-email before an account exists without placeholder `users` rows |
| D-06 | Refresh-token families in `refresh_tokens` (`family_id`, `parent_token_id`, `generation`) | Supports rotation, reuse detection and logout-by-session; requires internal `sid` access-token claim |
| D-07 | Per-user notification receipts | Correct broadcast read/dismiss state without fan-out-only limits or shared read flags |
| D-08 | Enhanced stock reference check | Fixes the draft gap where `manual` movements had no reference id yet were required to have one |
| D-09 | Stock ledger append-only by application; product delete cascades its ledger rows | Ledger cannot be edited; a product with no sale history can still be deleted cleanly |
| D-10 | Category deletion nulls product category in application, not via composite `SET NULL` | Oracle composite `SET NULL` would null NOT NULL `business_id` |
| D-11 | Import preview parsed from file; validation stored as JSON CLOB | No extra per-row table; contract row cap keeps JSON bounded; file is source of truth for preview |
| D-12 | Exports/report documents and assistant follow-ups are not persisted | They are deterministic/derived outputs; avoids stale artefacts and cleanup jobs |
| D-13 | Audit log table included; billing tables deferred | Audit is a low-risk append-only requirement; billing rules/prices are unresolved (`PENDING DECISION DB-01`) |
| D-14 | `products.is_active` and `businesses.is_active` exist internally | Safety flags for future deactivation; public API exposure is unresolved (API-04/API-05) |
| D-15 | No pre-aggregated dashboard/report tables in v1 | Tenant data volumes at launch are small; transactional indexes are sufficient until measured |

### 5.1 Access-token `sid` claim (internal)

`API_CONTRACT.md §2` lists JWT claims `sub`, `exp`, `iat`, `jti`, `type` and requires logout to revoke
the refresh-token family bound to the current access token. To make that possible without a session
lookup table, the access token **must additionally carry `sid` = `refresh_tokens.family_id`**. This is
an internal claim; the frontend treats access tokens as opaque and no response shape changes. Refresh
tokens remain opaque random strings; only their SHA-256 hex hash is stored.

### 5.2 Money, rounding and dates

- Computations use Oracle `NUMBER` precision; services round money to 2 decimals only when serialising
  (half-up as implemented consistently in Django with `Decimal`). Never use floats.
- Range filters on `sales.sale_date` / `expenses.expense_date` compare `DATE` values directly.
- Business-local "today" is computed with Python `zoneinfo` using `businesses.timezone`, never the DB
  session timezone. For `occurred_at` filters (`stock_movements`), the service converts the local date
  range to UTC half-open timestamps `[start, end)` before querying.

### 5.3 Derived formulas

The SQL-level ledger reconciliation, stock status rules and financial formulas are unchanged in
meaning from the approved draft `DATABASE_DESIGN.md §5.3`; the authoritative implementation notes are
repeated here so backend work does not depend on a root draft:

- Revenue = `SUM(net_amount)` of `completed` sales in range.
- COGS = `SUM(sale_items.quantity * sale_items.unit_cost)` for those sales.
- Gross profit = Revenue − COGS.
- Expenses = `SUM(amount)` where `expense_date` in range.
- Net profit = Revenue − COGS − Expenses.
- Orders = count of `completed` sales in range.
- `period_comparison.profit = revenue − expenses` (operating view, excludes COGS);
  `net_profit` KPI includes COGS.
- Stock status: `out_of_stock` when `current_stock <= 0`; `low_stock` when
  `0 < current_stock <= low_stock_threshold`; otherwise `in_stock`.
- Stock value = `SUM(current_stock * purchase_price)` over active products.
- Previous-period comparison uses the equal-length window immediately before the selected range. A
  previous value of zero produces `change_percent = 0`, `trend = flat`; `|change| < 0.05` is flat.

---

## 6. Transaction boundaries

| Operation | Transaction contents | Locking |
| --- | --- | --- |
| Register/login | Create/read user, create token family + first refresh token if issuing session | Unique email / token hash |
| Refresh | Lock refresh row by hash | `SELECT ... FOR UPDATE` on token row; family revocation on reuse |
| Create business | Insert `businesses` + owner `business_members` (+ default flag if first) | Unique `ux_bm_default`; transaction |
| Invite member | Lock/business-check; insert `business_members` invited row or active row | Unique pending-email and business-user constraints |
| Accept invite | Lock invite row by token hash; attach/create user; activate membership | Row lock; unique `uq_bm_business_user` |
| Change role/remove member | Lock business owner rows for update; enforce last active owner; update/delete | `SELECT ... FOR UPDATE` on owner memberships |
| Create sale | Lock sequence row; lock/read products; validate stock; insert sale + items; insert `sale` movements; update balances; notifications | Sequence row `FOR UPDATE`; product rows `FOR UPDATE` (consistent order by product id) |
| Refund sale | Lock sale; require `completed`; insert `return` movements; restore stock; set `refunded` | Sale row `FOR UPDATE`; product rows `FOR UPDATE` |
| Manual stock movement | Lock product; validate resulting stock >= 0; insert movement; update balance; optional notification | Product row `FOR UPDATE` |
| Product create | Insert product; if opening stock > 0 insert `opening` movement | Transaction |
| Product delete | Check no `sale_items`; delete product (ledger cascades) | Unique/FK `fk_sitem_product`; lock product |
| Category delete | Set `products.category_id = NULL` for the tenant/category, delete category | Transaction; scoped update |
| Expense category delete | Check no `expenses`; reject `409 CATEGORY_USE` or delete | FK `fk_expenses_category` |
| Import validate | Update job status/validation JSON after parsing file; no target writes | Lock job row if concurrent; no partial writes |
| Import commit | Lock job; require `validated`; re-validate; apply target writes; update job completed | Job row `FOR UPDATE`; target rows same locks as sale/product/expense creation |
| Notification read/dismiss | Upsert receipt for `(notification_id, user_id)` only if notification visible | PK `pk_notifrcpt`; visibility check |
| Assistant send | Create conversation if needed; insert user message; call provider outside transaction; insert assistant message / mark failed | Conversation row; provider call must not hold DB transaction open if avoidable |

Every service method that mutates tenant data filters every lookup by the resolved `business_id` from
the URL and active membership. A `business_id` in a request body is never accepted as authority.

---

## 7. Read model and performance posture

- Dashboard and all six reports are computed by aggregate queries over `sales`, `sale_items`,
  `expenses`, `products`, `categories` and `v_product_stock_status`. No materialised views in v1.
- Product list default sort is `-created_at`; indexes cover `(business_id, is_active, created_at)`,
  name, category, stock and selling price. Search uses `%term%` and is not index-accelerated at launch.
- Sales list default is `-sale_date`; status/payment filters have dedicated composite indexes. The
  `completed` analytics path uses `ix_sales_status_date (business_id, status, sale_date, net_amount)`.
- Notification badge/list uses separate targeted and broadcast indexes plus `notification_receipts`
  PK for the per-caller read projection.
- Pagination is offset-based per contract (`page`, `page_size` max 100). Deep-page latency will be
  monitored; keyset pagination or monthly partitioning is a future optimization, not a launch change.
- Full index inventory and expected access paths are in [`INDEXING_STRATEGY.md`](./INDEXING_STRATEGY.md).

---

## 8. Lifecycle and retention summary

| Data | Lifecycle |
| --- | --- |
| Users | Soft-disable via `is_active = 0`; hard delete is an admin operation that first transfers ownership |
| Refresh tokens | Rows revoked on rotation/logout/reuse/password change; expired rows cleaned by scheduled job |
| Password reset tokens | Single-use; expired/used rows purged by scheduled job |
| Invitations | Pending until accepted or expired; expired invitation rows are purged (or re-invited) by service job; no email delivery in M1 scope until decided |
| Sales/expenses/stock | Operational history; no end-user delete for sales; expenses can be deleted by owner/manager; stock ledger never edited |
| Imports | Job metadata retained for history; raw upload file object removed after retention window once no pending review (proposed 30 days) |
| Notifications | Read state via receipts; can be pruned by age in a future job (no automatic retention in v1) |
| Assistant | User may delete a conversation, cascading messages; no soft delete in v1 |
| Audit logs | Append-only; retention and purge policy **PENDING DECISION DB-02**; controlled business purge removes them with the tenant |
| Business | Deactivation via `businesses.is_active` is internal for now; hard purge is a controlled service action (see relationship doc), not an FK cascade |

---

## 9. PENDING DECISIONS

| ID | Decision | Why it is unresolved | Impact / recommendation |
| --- | --- | --- | --- |
| **DB-01** | Billing/subscription tables | `PROJECT_SPEC.md §7.14` says not modelled yet; M8 names plans/subscriptions; pricing is indicative (D1) and payment provider is unset | Do not create billing tables until product owner approves plan/limit/cycle/provider/invoice rules. Proposed minimum later: `plans`, `subscriptions`, `billing_invoices`; none belong in a migration before approval |
| **DB-02** | Audit coverage, retention and read surface | M8 milestone says audit logs and admin tooling; no event list, retention period or endpoint is approved | Table is included; instrument sensitive actions incrementally. Fix retention (e.g. 24 months) and admin-only API before M8 |
| **API-01** | Invited `BusinessMember.user` shape | `BusinessMember.user` is a non-null `UserSummary` with `id`, but an invited row has no `users.id` | See [`API_DATABASE_MAPPING.md`](../docs/API_DATABASE_MAPPING.md) §5. Schema supports either resolution |
| **API-02** | Invitation acceptance endpoints/email delivery/token TTL | Contract has no accept/resend/revoke/expire endpoints; M1 says invitations but email is out of M0 scope | Schema stores hash/expiry; define endpoints and TTL (proposed 7 days) before exposing invite UX |
| **API-03** | Suspend/reactivate membership | Status `suspended` and filter exist, but no endpoint can set it | Schema/constraint supports it; add Owner-only action or remove from v1 API surface |
| **API-04** | Product deactivate/reactivate | `PRODUCT_IN_USE` suggests deactivation, but no API field/endpoint exposes `is_active` | Add explicit endpoints/field or stop suggesting deactivation until an endpoint exists |
| **API-05** | Business deactivate/delete/ownership transfer | Settings danger zone mentions these; no endpoints; token/schema supports internal `is_active` and controlled purge | Define ownership-transfer and tenant-deletion flows; purge order is documented in `RELATIONSHIP_CONSTRAINTS.md §6` |
| **API-06** | Password-reset completion and email verification endpoints | `password_reset_tokens` and `users.email_verified_at` exist; contract has request only | Add confirm endpoints before email delivery; frontend screens also needed |
| **API-07** | Low-stock throttle boundary | Contract says at most once per product per day per type; business timezone/date boundary is implicit | Recommended: business-local calendar day, one row per active recipient per type; enforce with `dedupe_key` |

No other unresolved requirement is assumed silently. When a decision is made, update this file,
`TABLE_SPECIFICATION.md`, `FINAL_ERD.md`, affected indexes/constraints and `DATABASE_CHANGELOG.md` in
one change set.
