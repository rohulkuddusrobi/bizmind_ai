# BizMind AI — Indexing Strategy

| | |
| --- | --- |
| **Status** | Definitive index and access-path design (companion to [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md)) |
| **Engine** | Oracle Database 26ai Free / Autonomous Database, schema `BIZMIND_USER` |
| **Principle** | Index for the documented API access paths and tenant-scoped foreign keys; avoid speculative indexes until measured |

All indexes below are named exactly as in `TABLE_SPECIFICATION.md`. Oracle creates the backing index
for every `PRIMARY KEY` and `UNIQUE` constraint with the constraint's name (same name shown here).
Function-based indexes (`LOWER(...)`, `UPPER(...)`, `CASE ...`) are standalone `CREATE [UNIQUE] INDEX`
objects. Names are ≤ 30 characters.

---

## 1. Design rules

1. **Tenant first.** Almost every tenant query filters or joins on `business_id = :b`; composite
   indexes therefore lead with `business_id` (except tables reached by globally unique id such as
   notifications/sales where the PK is the lookup, and the audit actor FK index which leads with
   `actor_user_id` for FK maintenance).
2. **One index serves equality + order.** For paginated lists, put tenant/filter columns first, then
   the sort columns (for example `(business_id, is_active, created_at DESC)`).
3. **Function-based indexes for case-insensitive uniqueness.** Emails, SKUs, category names and
   expense-category names are unique ignoring case. The service must query with the same expression
   (`LOWER(email)`, `UPPER(sku)`, `LOWER(name)`) to use the index.
4. **Tenant composite FK support.** Parent composite unique keys (`(id, business_id)` etc.) and child
   indexes on the FK columns make cascades and NO-ACTION checks efficient and enforce consistency.
5. **No bitmap indexes in the OLTP schema.** Low-cardinality flags (`status`, `is_active`, `role`) are
   combined with high-cardinality tenant columns in B-tree composites; bitmap indexes are unsuitable for
   concurrent transactional writes.
6. **No index on every column.** Optional actor columns (`created_by`, `invited_by`) are deliberately
   unindexed except `audit_logs.actor_user_id`; see §5.
7. **No pre-aggregated tables or materialized views in v1.** Dashboard/report queries aggregate
   transactional rows using date/status indexes. Add materialised views only after production query
   measurements.

---

## 2. Primary access paths

| API / use case | Main predicate / order | Primary index |
| --- | --- | --- |
| Login by email | `LOWER(email) = :email` | `ux_users_email` |
| Load current user | `id = :sub` | `pk_users` |
| Refresh token exchange | `token_hash = :hash` | `uq_refresh_tokens_hash` |
| Revoke token family | `family_id = :fid` | `ix_rt_family` |
| Password-change revoke / token cleanup | `user_id = :uid`, expiry | `ix_rt_user` |
| Reset token lookup | `token_hash = :hash` | `uq_prt_hash` |
| Invalidate prior reset tokens | `user_id = :uid` | `ix_prt_user` |
| List my businesses | `user_id = :uid AND status = 'active'` ordered by default then `created_at` | `ix_bm_user` + `ux_bm_default` |
| Resolve membership on request | `business_id = :b AND user_id = :uid` | `uq_bm_business_user` |
| Active owners / member count | `business_id = :b AND status = 'active'` | `ix_bm_business_status` |
| Pending invitations | `business_id = :b AND LOWER(invited_email) = ...` | `ux_bm_pending_email` |
| Accept invitation | `invite_token_hash = :hash` | `ux_bm_invite_hash` |
| Default business | `user_id = :uid AND is_default = 1` | `ux_bm_default` |
| Categories sorted by name | `business_id = :b ORDER BY name` | `ix_categories_business` |
| Duplicate category name | `business_id = :b AND LOWER(name) = ...` | `ux_categories_name` |
| Product list default `-created_at` | `business_id = :b AND is_active = 1 ORDER BY created_at DESC` | `ix_products_created` |
| Product list `name` / `-name` | `business_id = :b AND is_active = 1 ORDER BY name` | `ix_products_name` |
| Product category filter | `business_id = :b AND category_id = :c` | `ix_products_category` |
| Product stock filter/sort | `business_id = :b AND is_active = 1 AND current_stock ...` | `ix_products_stock` + view rule |
| Product price sort | `business_id = :b AND is_active = 1 ORDER BY selling_price` | `ix_products_selling` |
| Duplicate SKU | `business_id = :b AND UPPER(sku) = ...` | `ux_products_sku` |
| Product stock lookup for sale | `id = :p AND business_id = :b FOR UPDATE` | `pk_products` (single tenant UUID lookup) |
| Sales list default / date range | `business_id = :b` + date range `ORDER BY sale_date DESC, created_at DESC` | `ix_sales_list` |
| Sales by status + completed revenue | `business_id = :b AND status = 'completed'` + date range + `SUM(net_amount)` | `ix_sales_status_date` |
| Sales by payment method | `business_id = :b AND payment_method = :m` + date range | `ix_sales_payment_date` |
| Invoice number lookup / uniqueness | `business_id = :b AND invoice_number = :n` | `uq_sales_invoice` |
| Sale items by sale | `sale_id = :s AND business_id = :b` | `ix_sitem_sale` |
| Product performance / product-in-use | `business_id = :b AND product_id = :p` | `ix_sitem_product` |
| Expense categories sorted | `business_id = :b ORDER BY name` | `ix_expcat_business` |
| Duplicate expense category name | `business_id = :b AND LOWER(name) = ...` | `ux_expcat_name` |
| Expenses list default / date range | `business_id = :b` + date range `ORDER BY expense_date DESC, created_at DESC` | `ix_expenses_list` |
| Expenses by category | `business_id = :b AND category_id = :c` + date range | `ix_expenses_category` |
| Expenses by payment method | `business_id = :b AND payment_method = :m` + date range | `ix_expenses_payment` |
| Product movement history | `business_id = :b AND product_id = :p ORDER BY occurred_at DESC` | `ix_stkmov_product` |
| All movements / date range | `business_id = :b` + occurred range `ORDER BY occurred_at DESC` | `ix_stkmov_business` |
| Sale refund/import reference lookup | `business_id = :b AND reference_type = :t AND reference_id = :id` | `ix_stkmov_ref` |
| Import history | `business_id = :b ORDER BY created_at DESC` | `ix_impjob_history` |
| Import history filtered by status | `business_id = :b AND status = :s ORDER BY created_at DESC` | `ix_impjob_status` |
| Targeted notification inbox / badge | `business_id = :b AND user_id = :uid ORDER BY created_at DESC` | `ix_notif_inbox` |
| Broadcast notices | `business_id = :b AND user_id IS NULL ORDER BY created_at DESC` | `ix_notif_broadcast` |
| Low-stock throttle check | `business_id = :b AND user_id = :uid AND dedupe_key = :k` | `ux_notif_dedupe` |
| Receipt for caller/notice | `notification_id = :n AND business_id = :b AND user_id = :uid` | `pk_notifrcpt` |
| Caller receipts (dismiss/cleanup) | `business_id = :b AND user_id = :uid` | `ix_notifrcpt_user` |
| My conversations, recent first | `business_id = :b AND user_id = :uid ORDER BY updated_at DESC` | `ix_asstconv_list` |
| Messages in conversation | `conversation_id = :c AND business_id = :b ORDER BY created_at` | `ix_asstmsg_conv` |
| Audit tenant timeline | `business_id = :b ORDER BY created_at DESC` | `ix_audit_business` |
| Audit history of an entity | `business_id = :b AND entity_type = :t AND entity_id = :id` | `ix_audit_entity` |
| Audit actions by actor in tenant | `actor_user_id = :u AND business_id = :b ORDER BY created_at DESC` | `ix_audit_actor` |

---

## 3. Complete index inventory

### 3.1 Identity and tenancy

| Table | Index | Type | Columns / expression | Purpose |
| --- | --- | --- | --- | --- |
| `users` | `pk_users` | PK | `id` | Primary lookup |
| `users` | `ux_users_email` | Unique, function-based | `LOWER(email)` | Case-insensitive login uniqueness |
| `refresh_tokens` | `pk_refresh_tokens` | PK | `id` | Primary lookup |
| `refresh_tokens` | `uq_refresh_tokens_hash` | Unique | `token_hash` | Refresh lookup; hash uniqueness |
| `refresh_tokens` | `ix_rt_family` | B-tree | `family_id, revoked_at` | Revoke family on reuse/logout; active family lookup |
| `refresh_tokens` | `ix_rt_user` | B-tree | `user_id, expires_at` | Password-change revoke-all; cleanup |
| `refresh_tokens` | `ix_rt_parent` | B-tree | `parent_token_id` | FK maintenance for self-reference (`ON DELETE SET NULL`) |
| `password_reset_tokens` | `pk_password_reset_tokens` | PK | `id` | Primary lookup |
| `password_reset_tokens` | `uq_prt_hash` | Unique | `token_hash` | Reset token lookup |
| `password_reset_tokens` | `ix_prt_user` | B-tree | `user_id, expires_at` | Invalidate prior tokens; cleanup |
| `businesses` | `pk_businesses` | PK | `id` | Tenant root lookup |
| `business_members` | `pk_business_members` | PK | `id` | Member id lookup scoped by business |
| `business_members` | `uq_bm_business_user` | Unique | `business_id, user_id` | Membership resolution; parent for composite FKs; duplicate guard |
| `business_members` | `ix_bm_user` | B-tree | `user_id, status` | `GET /me/businesses`; login hydration |
| `business_members` | `ux_bm_default` | Unique, function-based | `CASE WHEN is_default = 1 THEN user_id END` | At most one default business per user |
| `business_members` | `ix_bm_business_status` | B-tree | `business_id, status` | Active member fan-out; invitation/owner checks |
| `business_members` | `ux_bm_pending_email` | Unique, function-based | `business_id, LOWER(CASE WHEN status = 'invited' THEN invited_email END)` | One pending invite per email per business |
| `business_members` | `ux_bm_invite_hash` | Unique | `invite_token_hash` | Invite acceptance lookup (NULLs allowed many) |
| `document_sequences` | `pk_document_sequences` | PK | `business_id, doc_type` | Direct row lock / increment |

### 3.2 Catalogue and sales

| Table | Index | Type | Columns | Purpose |
| --- | --- | --- | --- | --- |
| `categories` | `pk_categories` | PK | `id` | Lookup |
| `categories` | `uq_cat_tenant` | Unique | `id, business_id` | Composite FK parent; tenant-safe id lookup |
| `categories` | `ux_categories_name` | Unique, function-based | `business_id, LOWER(name)` | Case-insensitive duplicate name guard |
| `categories` | `ix_categories_business` | B-tree | `business_id, name` | Sorted category list; product counts |
| `products` | `pk_products` | PK | `id` | Lock/read by product id |
| `products` | `uq_products_tenant` | Unique | `id, business_id` | Composite FK parent |
| `products` | `ux_products_sku` | Unique, function-based | `business_id, UPPER(sku)` | Duplicate SKU guard and SKU search |
| `products` | `ix_products_created` | B-tree | `business_id, is_active, created_at DESC` | Default `-created_at` list and active filter |
| `products` | `ix_products_name` | B-tree | `business_id, is_active, name` | Name sort/filter |
| `products` | `ix_products_category` | B-tree | `business_id, category_id` | Category filter, counts, category delete update, FK check |
| `products` | `ix_products_stock` | B-tree | `business_id, is_active, current_stock` | Stock sort, out-of-stock/low-stock queries |
| `products` | `ix_products_selling` | B-tree | `business_id, is_active, selling_price` | Selling-price sort |
| `sales` | `pk_sales` | PK | `id` | Sale lock/read; refund target |
| `sales` | `uq_sales_tenant` | Unique | `id, business_id` | Composite FK parent |
| `sales` | `uq_sales_invoice` | Unique | `business_id, invoice_number` | Invoice uniqueness/lookup; final race guard |
| `sales` | `ix_sales_list` | B-tree | `business_id, sale_date DESC, created_at DESC` | Default sales list, date ranges, recent activity |
| `sales` | `ix_sales_status_date` | B-tree | `business_id, status, sale_date, net_amount` | Status filter; completed revenue aggregation |
| `sales` | `ix_sales_payment_date` | B-tree | `business_id, payment_method, sale_date` | Payment filter and breakdowns |
| `sale_items` | `pk_sale_items` | PK | `id` | Row lookup |
| `sale_items` | `ix_sitem_sale` | B-tree | `sale_id, business_id` | Sale detail, cascade-support for `fk_sitem_sale` |
| `sale_items` | `ix_sitem_product` | B-tree | `business_id, product_id` | Top products; product-in-use check; FK check |

### 3.3 Expenses

| Table | Index | Type | Columns | Purpose |
| --- | --- | --- | --- | --- |
| `expense_categories` | `pk_expense_categories` | PK | `id` | Lookup |
| `expense_categories` | `uq_expcat_tenant` | Unique | `id, business_id` | Composite FK parent |
| `expense_categories` | `ux_expcat_name` | Unique, function-based | `business_id, LOWER(name)` | Case-insensitive duplicate name guard |
| `expense_categories` | `ix_expcat_business` | B-tree | `business_id, name` | Sorted list and counts |
| `expenses` | `pk_expenses` | PK | `id` | Lookup/update/delete |
| `expenses` | `ix_expenses_list` | B-tree | `business_id, expense_date DESC, created_at DESC` | Default list, date range, summaries |
| `expenses` | `ix_expenses_category` | B-tree | `business_id, category_id, expense_date` | Category filter/breakdown; FK check for category delete |
| `expenses` | `ix_expenses_payment` | B-tree | `business_id, payment_method, expense_date` | Payment-method filter |

### 3.4 Inventory, imports and notifications

| Table | Index | Type | Columns | Purpose |
| --- | --- | --- | --- | --- |
| `stock_movements` | `pk_stock_movements` | PK | `id` | Lookup |
| `stock_movements` | `ix_stkmov_product` | B-tree | `business_id, product_id, occurred_at DESC` | Product history; FK cascade support |
| `stock_movements` | `ix_stkmov_business` | B-tree | `business_id, occurred_at DESC` | All-ledger list and date ranges |
| `stock_movements` | `ix_stkmov_ref` | B-tree | `business_id, reference_type, reference_id` | Sale refund / import traceability |
| `import_jobs` | `pk_import_jobs` | PK | `id` | Job lookup/lock |
| `import_jobs` | `ix_impjob_history` | B-tree | `business_id, created_at DESC` | Import history |
| `import_jobs` | `ix_impjob_status` | B-tree | `business_id, status, created_at DESC` | History filtered by status |
| `notifications` | `pk_notifications` | PK | `id` | Notice lookup |
| `notifications` | `uq_notif_tenant` | Unique | `id, business_id` | Composite FK parent |
| `notifications` | `ix_notif_inbox` | B-tree | `business_id, user_id, created_at DESC` | Targeted inbox/badge; member FK check |
| `notifications` | `ix_notif_broadcast` | B-tree | `business_id, created_at DESC` | Broadcast notices and latest feed |
| `notifications` | `ux_notif_dedupe` | Unique | `business_id, user_id, dedupe_key` | Per-recipient low-stock throttle (see null notes below) |
| `notification_receipts` | `pk_notifrcpt` | PK | `notification_id, business_id, user_id` | Receipt lookup; composite FK support |
| `notification_receipts` | `ix_notifrcpt_user` | B-tree | `business_id, user_id, dismissed_at` | Caller receipts, dismissed filtering, member FK check |

**Null semantics notes.** Oracle does not index rows where all indexed columns are NULL and treats
partial null keys as distinct for uniqueness. Therefore:

- `ux_notif_dedupe` blocks duplicate `(business_id, user_id, dedupe_key)` rows for targeted notices; rows
  with `user_id IS NULL` (broadcast) or `dedupe_key IS NULL` are not deduplicated by it.
- `ux_bm_pending_email` blocks duplicate pending invites per business/email; active/suspended rows have a
  NULL expression and are not constrained.
- `ux_bm_default` allows many non-default rows (NULL expression) and one default per user.
- `ux_bm_invite_hash` allows many NULL hashes.

### 3.5 Assistant and audit

| Table | Index | Type | Columns | Purpose |
| --- | --- | --- | --- | --- |
| `assistant_conversations` | `pk_asstconv` | PK | `id` | Lookup |
| `assistant_conversations` | `uq_asstconv_tenant` | Unique | `id, business_id` | Composite FK parent for messages |
| `assistant_conversations` | `ix_asstconv_list` | B-tree | `business_id, user_id, updated_at DESC` | Private list, recent first; member FK check |
| `assistant_messages` | `pk_assistant_messages` | PK | `id` | Lookup |
| `assistant_messages` | `ix_asstmsg_conv` | B-tree | `conversation_id, business_id, created_at` | Ordered messages; cascade support |
| `audit_logs` | `pk_audit_logs` | PK | `id` | Lookup |
| `audit_logs` | `ix_audit_business` | B-tree | `business_id, created_at DESC` | Tenant audit timeline / purge |
| `audit_logs` | `ix_audit_entity` | B-tree | `business_id, entity_type, entity_id, created_at DESC` | Entity history |
| `audit_logs` | `ix_audit_actor` | B-tree | `actor_user_id, business_id, created_at DESC` | Actor history; FK `ON DELETE SET NULL` check uses leading `actor_user_id` |

---

## 4. Function-based index rules

| Index | Expression | Service query requirement |
| --- | --- | --- |
| `ux_users_email` | `LOWER(email)` | Emails are stored lower-case; use `LOWER(:input) = LOWER(email)` or the stored lower-case value |
| `ux_products_sku` | `UPPER(sku)` | Compare with `UPPER(sku) = UPPER(:input)` for duplicate checks/lookup |
| `ux_categories_name` | `LOWER(name)` | Compare with `LOWER(name) = LOWER(:name)` |
| `ux_expcat_name` | `LOWER(name)` | Compare with `LOWER(name) = LOWER(:name)` |
| `ux_bm_default` | `CASE WHEN is_default = 1 THEN user_id END` | Not queried directly; maintenance only |
| `ux_bm_pending_email` | `business_id, LOWER(CASE WHEN status = 'invited' THEN invited_email END)` | Service duplicate-invite check uses `status = 'invited'` and `LOWER(invited_email)` |
| `ux_notif_dedupe` | plain columns | Throttle check uses exact `(business_id, user_id, dedupe_key)` (no functions) |

Oracle requires expression-based indexes to be deterministic; all above are deterministic. Do not add
`NLS_*`-dependent expressions. The `ck_users_email_lower`, `ck_bm_inv_email` checks keep stored values
lower-case, so API output stays predictable.

---

## 5. Deliberately unindexed columns

- `created_by` on `businesses`, `products`, `sales`, `expenses`, `stock_movements`, `import_jobs`;
  `invited_by` on `business_members`. These optional actor links are used only for display and
  `ON DELETE SET NULL`. User hard-deletion is an administrative operation; scanning these tables is
  acceptable and avoids six extra indexes on write-heavy tables. Add indexes only if a measured admin
  query needs them.
- `businesses` has no secondary indexes: every tenant lookup uses `id`.
- Full-text-style `search` filters (`%term%` on product name/SKU, sales invoice/customer, expense
  description/reference, assistant title) are **not index-accelerated at launch**. They are bounded by
  tenant size and pagination. If search latency becomes material, add Oracle Text (`CONTEXT`) indexes or
  prefix-optimized search; do not expect a normal B-tree to serve leading-wildcard `LIKE`.
- `sort=-net_amount` on sales, `sort=-amount`/`amount` on expenses, and `sort=-stock_value` on
  inventory may require an in-memory sort of the filtered tenant result set because the existing
  composites are date-ordered. Acceptable at launch scale; add covering sort indexes only with evidence.
- Movement-type filtering uses `ix_stkmov_business` then filters; a dedicated
  `(business_id, movement_type, occurred_at DESC)` is a future option if volumes justify it.

---

## 6. Query and pagination considerations

- **Tenant predicate always present.** Even with a globally unique `id` PK, application queries include
  `business_id`; an index lookup on `id` is cheap, and scoping is mandatory for correctness.
- **Pagination.** Offset pagination (`page`, `page_size` max 100) is implemented as
  `ORDER BY <indexed sort> OFFSET ... FETCH NEXT ...` (or `ROW_NUMBER()`), plus a count query with the
  same tenant/filter predicates. Deep offsets get slower roughly linearly; revisit with keyset pagination
  or exports when a tenant's history is large.
- **Dashboard/report ranges.** Date predicates are inclusive on `DATE` columns (`sale_date`,
  `expense_date`) and half-open UTC timestamp bounds for `stock_movements.occurred_at`. Indexes cover
  the range; aggregates (`SUM`, `COUNT`, `GROUP BY`) may scan all rows in the range, which is expected.
  `sales` has `net_amount` in `ix_sales_status_date`; COGS necessarily joins `sale_items` and sums
  `quantity * unit_cost`.
- **Monthly series.** Grouping by month over up to 12 months uses the date filters; avoid function
  wrappers on the indexed date column in the `WHERE` clause (apply `TRUNC`/format on the selected
  expression or in Python, never on the filtered column).
- **Inventory.** `v_product_stock_status` is a simple projection over `products`; filters on
  `stock_status` are expressed with the equivalent predicate on `current_stock` and
  `low_stock_threshold` so `ix_products_stock` remains usable, then the view computes the label. Avoid
  wrapping indexed columns in functions in predicates.
- **Notifications.** The visible feed is `(user_id = :caller OR user_id IS NULL)` plus receipt join.
  Oracle can combine `ix_notif_inbox` and `ix_notif_broadcast` (OR expansion/UNION ALL); verify the plan
  and keep the predicate exactly of that form. Read-state projection joins `notification_receipts` on
  its PK `(notification_id, business_id, user_id)`.
- **Imports.** Job history and lookup use PK/business indexes. File preview/validation reads the stored
  object, not the database; large JSON documents are not indexed.
- **Assistant.** Conversation messages are retrieved by `(conversation_id, business_id, created_at)`;
  list uses `(business_id, user_id, updated_at DESC)`. No index on message `content`.

---

## 7. Maintenance and capacity guidance

- Gather optimizer statistics after migrations and bulk import commits. Do not rely on dynamic sampling
  for production reports.
- All indexes are standard B-tree. Rebuild/reorganize only when evidence shows fragmentation or
  statistics problems; Automatic Segment Space Management is default in Oracle 26ai.
- **No partitioning in v1.** If a few tenants grow very large, candidates are range partitioning by
  `sale_date` / `expense_date` / `occurred_at` (monthly) with local indexes, and archive/retention jobs.
  Partitioning changes PK/unique-index shape (global indexes vs local unique keys) and needs an approved
  migration and changelog entry.
- **No materialized views in v1.** If dashboard/report latency becomes an issue, consider
  materialized views refreshed on commit for tenant-level daily summaries; that is a new schema object
  requiring documentation before implementation.
- **Index count trade-off.** Write-heavy tables (`stock_movements`, `sale_items`, `notifications`,
  `audit_logs`) carry only the indexes required for their documented queries/FKs. Do not add speculative
  indexes without a query plan and measured latency.
- Every index addition/removal is a schema change: update `TABLE_SPECIFICATION.md`, this document and
  `docs/DATABASE_CHANGELOG.md`, and ship it through a reviewed Django migration rather than manual DDL.
