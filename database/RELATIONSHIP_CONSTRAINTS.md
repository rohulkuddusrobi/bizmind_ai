# BizMind AI — Relationship Constraints and Delete Behaviour

| | |
| --- | --- |
| **Status** | Companion to [`FINAL_ERD.md`](./FINAL_ERD.md) and [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md) |
| **Scope** | Every foreign key, delete rule, cross-tenant integrity barrier and controlled purge order |
| **Engine** | Oracle Database 26ai Free / Autonomous Database, schema `BIZMIND_USER` |

If this document and a root draft disagree, the schema documents in this folder win. Constraint names
below match `TABLE_SPECIFICATION.md` exactly; Codex must not rename them silently.

---

## 1. Foreign-key conventions

- **NO ACTION** (no `ON DELETE` clause) is the default. The parent cannot be deleted while any child
  references it; the service decides whether to return `409`, null a nullable reference explicitly, or
  delete children first.
- **CASCADE** is used only for genuinely dependent child rows (line items, stock ledger rows that are
  not history-bearing once a never-sold product is removed, per-user notification state, chat messages
  and membership-owned private rows). It is **never** used from `businesses` or `users` to business data
  except membership-owned private rows explicitly listed in §1.2.
- **SET NULL** is used only for single-column optional "who did it" references. It is never used on a
  composite tenant FK because nulling `business_id` would violate NOT NULL.
- **Composite tenant FKs** include `business_id` in both child and parent columns. They are the database
  barrier that prevents cross-tenant references even if a service bug passes a foreign id.
- **MATCH SIMPLE (Oracle default)**: if any column of a composite FK is NULL, the constraint is not
  checked. Two FKs intentionally rely on this:
  - `fk_products_category`: `category_id IS NULL` means uncategorised (allowed).
  - `fk_notif_member`: `user_id IS NULL` means broadcast to all members (allowed).
  Every other composite key uses NOT NULL columns and is always checked.

### 1.1 Required composite parent keys

A composite FK can only reference a parent with a matching UNIQUE key. These are part of the schema:

| Parent table | Unique key | Columns | Used by |
| --- | --- | --- | --- |
| `categories` | `uq_cat_tenant` | `(id, business_id)` | `products` |
| `products` | `uq_products_tenant` | `(id, business_id)` | `sale_items`, `stock_movements` |
| `sales` | `uq_sales_tenant` | `(id, business_id)` | `sale_items` |
| `expense_categories` | `uq_expcat_tenant` | `(id, business_id)` | `expenses` |
| `business_members` | `uq_bm_business_user` | `(business_id, user_id)` | `notifications`, `notification_receipts`, `assistant_conversations` |
| `notifications` | `uq_notif_tenant` | `(id, business_id)` | `notification_receipts` |
| `assistant_conversations` | `uq_asstconv_tenant` | `(id, business_id)` | `assistant_messages` |

Oracle allows a UNIQUE constraint on nullable `user_id` (multiple NULL rows are permitted). The
`business_members` key therefore also serves as the parent for composite FKs; NULL `user_id` invitation
rows are not referenced by anything.

### 1.2 What cascades and what does not

- Deleting an **owner / user account** (`users` row, administrative only) cascades that user's
  `refresh_tokens`, `password_reset_tokens` and `business_members` rows. The `business_members` cascade
  reaches the membership-owned private data declared in §4.2, §4.8 and §4.9 (`notifications` targeted to that user,
  `notification_receipts`, `assistant_conversations` → `assistant_messages`). It does **not** delete any
  sale, product, expense, stock movement, import job or audit row; their `created_by` / `actor_user_id`
  becomes NULL.
- Deleting a **business** is never a single `DELETE FROM businesses`. Membership-owned cascades and
  child cascades are listed for integrity, but the only supported full removal is the controlled
  procedure in §6 because many child FKs are NO ACTION and must be cleared in order.
- Deleting a **membership** (removing a member) cascades only that membership's private/dependent rows:
  targeted notifications to that member, that member's notification receipts, and that member's private
  assistant conversations (with their messages). It does not affect sales/expenses/imports/stock. It is
  only allowed if the business retains at least one active owner, and never on an owner row through the
  members endpoint (`409 INVALID_STATE` / `409 LAST_OWNER`).
- Deleting a **parent business record** directly in SQL will fail with an FK error as long as any
  NO ACTION child remains. That is intentional.

---

## 2. Complete foreign-key catalogue

### 2.1 Identity, tenancy and numbering

| Constraint | Child column(s) | Parent column(s) | On delete | Child null? | Behaviour and API mapping |
| --- | --- | --- | --- | --- | --- |
| `fk_refresh_tokens_user` | `refresh_tokens.user_id` | `users.id` | CASCADE | No | Account deletion removes sessions |
| `fk_rt_parent` | `refresh_tokens.parent_token_id` | `refresh_tokens.id` | SET NULL | Yes | Token cleanup may orphan the chain link; family still tracked by `family_id` |
| `fk_prt_user` | `password_reset_tokens.user_id` | `users.id` | CASCADE | No | Account deletion removes reset tokens |
| `fk_businesses_creator` | `businesses.created_by` | `users.id` | SET NULL | Yes | Business survives creator deletion |
| `fk_bm_business` | `business_members.business_id` | `businesses.id` | NO ACTION | No | Business cannot be deleted while members exist (purge first) |
| `fk_bm_user` | `business_members.user_id` | `users.id` | CASCADE | Yes (only invited rows) | Account deletion removes memberships; invited rows have NULL and are unaffected |
| `fk_bm_inviter` | `business_members.invited_by` | `users.id` | SET NULL | Yes | Membership survives inviter's account deletion |
| `fk_docseq_business` | `document_sequences.business_id` | `businesses.id` | NO ACTION | No | Deleted in purge step |

### 2.2 Catalogue and expenses

| Constraint | Child column(s) | Parent column(s) | On delete | Child null? | Behaviour and API mapping |
| --- | --- | --- | --- | --- | --- |
| `fk_categories_business` | `categories.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_products_business` | `products.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_products_category` | `products (category_id, business_id)` | `categories (id, business_id)` | NO ACTION | `category_id` Yes | Composite tenant FK. Category delete first nulls `category_id` for that tenant, then deletes; see §5.1 |
| `fk_products_creator` | `products.created_by` | `users.id` | SET NULL | Yes | Row survives creator deletion |
| `fk_expcat_business` | `expense_categories.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_expenses_business` | `expenses.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_expenses_category` | `expenses (category_id, business_id)` | `expense_categories (id, business_id)` | NO ACTION | No | Composite tenant FK. Category delete blocked while referenced → `409 CATEGORY_IN_USE` |
| `fk_expenses_creator` | `expenses.created_by` | `users.id` | SET NULL | Yes | Row survives creator deletion |

### 2.3 Sales and inventory

| Constraint | Child column(s) | Parent column(s) | On delete | Child null? | Behaviour and API mapping |
| --- | --- | --- | --- | --- | --- |
| `fk_sales_business` | `sales.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_sales_creator` | `sales.created_by` | `users.id` | SET NULL | Yes | Sale survives cashier deletion |
| `fk_sitem_sale` | `sale_items (sale_id, business_id)` | `sales (id, business_id)` | CASCADE | No | Lines belong to a sale; controlled purge/sale removal deletes lines; no public sale-delete endpoint |
| `fk_sitem_product` | `sale_items (product_id, business_id)` | `products (id, business_id)` | NO ACTION | No | Product with any sale line cannot be hard-deleted → `409 PRODUCT_IN_USE`; also blocks cross-tenant product reference |
| `fk_stkmov_business` | `stock_movements.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_stkmov_product` | `stock_movements (product_id, business_id)` | `products (id, business_id)` | CASCADE | No | Only deletes ledger when a never-sold product is hard-deleted; no cross-tenant movement |
| `fk_stkmov_creator` | `stock_movements.created_by` | `users.id` | SET NULL | Yes | System/import movements may already be NULL |

`sale_items.business_id` and `stock_movements.reference_id` need no separate FKs:
`sale_items.business_id` participates in both composite FKs; `reference_id` is polymorphic
(`sale` / `return` → `sales.id`; `import` → `import_jobs.id`) and is validated in the stock service
inside the tenant.

### 2.4 Imports, notifications, assistant and audit

| Constraint | Child column(s) | Parent column(s) | On delete | Child null? | Behaviour and API mapping |
| --- | --- | --- | --- | --- | --- |
| `fk_impjob_business` | `import_jobs.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_impjob_creator` | `import_jobs.created_by` | `users.id` | SET NULL | Yes | Job history survives creator deletion |
| `fk_notif_business` | `notifications.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_notif_member` | `notifications (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | `user_id` Yes | Targeted notice requires membership in the same business; broadcast (`user_id IS NULL`) skips the check; membership removal removes targeted notices |
| `fk_notifrcpt_notification` | `notification_receipts (notification_id, business_id)` | `notifications (id, business_id)` | CASCADE | No | Receipt cannot reference another tenant's notice; deleting notice removes receipts |
| `fk_notifrcpt_member` | `notification_receipts (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | No | Receipt owner must be a member of that business; member removal removes receipts |
| `fk_asstconv_business` | `assistant_conversations.business_id` | `businesses.id` | NO ACTION | No | Tenant scope |
| `fk_asstconv_member` | `assistant_conversations (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | No | Conversation owner must be a member; member removal deletes their private conversations; ownership within the tenant still checked by service |
| `fk_asstmsg_conv` | `assistant_messages (conversation_id, business_id)` | `assistant_conversations (id, business_id)` | CASCADE | No | Message cannot point at another tenant's conversation; deleting conversation removes messages |
| `fk_audit_business` | `audit_logs.business_id` | `businesses.id` | NO ACTION | No | Tenant scope; deleted only by tenant purge |
| `fk_audit_actor` | `audit_logs.actor_user_id` | `users.id` | SET NULL | Yes | Audit history survives actor account deletion; NULL means system/deleted actor |

That is **34 foreign keys** in total. Composite tenant FKs, membership links and ownership links are
supported by matching indexes; optional `created_by` / `invited_by` user links are intentionally left
unindexed because hard-deleting users is a rare administrative operation and no API lists records by
creator. The full index set and its access paths are in [`INDEXING_STRATEGY.md`](./INDEXING_STRATEGY.md).

---

## 3. Cross-tenant integrity rules

### 3.1 Three layers of protection

1. **Resolution layer (service).** Resolve the caller's active membership from the access token's user
   and the URL `business_id`. Never take `business_id` from a request body or query string as authority.
   No active membership (or only invited/suspended) → `404 NOT_FOUND` for every tenant endpoint.
2. **Query layer (service/ORM).** Every tenant query filters by the resolved `business_id`, and every
   lookup by a child id includes `business_id = :resolved`. A foreign key alone does not stop reading
   another tenant's row if the `WHERE` clause is missing.
3. **Constraint layer (database).** Composite tenant FKs reject any insert/update that pairs a child row
   in tenant A with a parent id in tenant B, even when a service check was missed. Direct `business_id`
   FKs guarantee the tenant root exists.

### 3.2 Tenant scoping matrix

| Table | `business_id` | DB tenant barrier | Service must also check |
| --- | --- | --- | --- |
| `businesses` | n/a (PK `id`) | root row | Membership exists for URL id |
| `business_members` | NOT NULL | FK to `businesses` | Only owners list/manage; last-owner rule |
| `document_sequences` | PK, NOT NULL | FK to `businesses` | Lock/allocate inside sale transaction only |
| `categories`, `expense_categories` | NOT NULL | FK to `businesses` | Name uniqueness per business; scoping on update/delete |
| `products` | NOT NULL | direct FK + composite category FK | Category lookup in same tenant; stock/lifecycle rules |
| `sales` | NOT NULL | FK to `businesses` | Sale item products all in same tenant (enforced by composite FK) |
| `sale_items` | NOT NULL | two composite FKs (sale, product) | Insert only with parent sale |
| `expenses` | NOT NULL | direct FK + composite category FK | Category in same tenant |
| `stock_movements` | NOT NULL | direct FK + composite product FK | Polymorphic `reference_id` lookup must include tenant |
| `import_jobs` | NOT NULL | FK to `businesses` | Target entity writes scoped to job's tenant |
| `notifications` | NOT NULL | direct FK + composite member FK for targeted rows | Visibility of broadcasts/targeted rows to caller |
| `notification_receipts` | NOT NULL | two composite FKs (notice, member) | Notice must be visible to caller before receipt write |
| `assistant_conversations` | NOT NULL | direct FK + composite member FK | Owner is the caller (`user_id` match), not just any member |
| `assistant_messages` | NOT NULL | composite FK to conversation | Caller owns parent conversation |
| `audit_logs` | NOT NULL | FK to `businesses` | `business_id` and actor from request context; no client input |

Global identity tables (`users`, `refresh_tokens`, `password_reset_tokens`) have no `business_id` and
are intentionally not tenant-owned. They must never be exposed through tenant endpoints without an
authorization check (for example, `GET /me/businesses` returns only the caller's active memberships).

### 3.3 What the database cannot enforce

- That the caller is authorized for the tenant (that is the membership check).
- That an assistant conversation belongs to the caller rather than another member of the same business
  (`fk_asstconv_member` only proves membership).
- That `audit_logs.actor_user_id` was a member at the time of the action (service sets it from context).
- That `stock_movements.reference_id` points to a sale/import in the same tenant (polymorphic; service
  validates and `business_id` scoping is mandatory).
- That `notifications.link` is an internal path (service validates; column is a string).
- At least one active owner per business (row-locked service transaction).
- Cross-row sums such as `sales.total_amount = SUM(line_total)` (sale transaction).
- That `notification_receipts.user_id` is the targeted recipient of a targeted notice (the service
  visibility predicate `user_id = :caller OR user_id IS NULL` is mandatory; the FK only proves the user
  belongs to the business).

---

## 4. Delete and lifecycle behaviour by entity

### 4.1 Business

No public hard delete endpoint exists in v1. `businesses.is_active` is an internal flag; suspend/delete
and ownership-transfer flows are **PENDING DECISION API-05**. A future hard removal must use §6, never
`DELETE FROM businesses` directly.

### 4.2 Member

- Removal endpoint: `DELETE /businesses/{business_id}/members/{member_id}` → `204`.
- Owner rows cannot be targeted (`409 INVALID_STATE`); a business must keep at least one active owner
  (`409 LAST_OWNER`).
- Removing a member deletes their membership row; cascades remove their targeted notifications, their
  receipts and their private conversations/messages. Their historical sales, expenses, stock movements
  and audit rows remain, with `created_by` still pointing at the user (the user account is not deleted).
- Invited rows have no `user_id`; revoke/expire invitation handling is **PENDING DECISION API-02**.
  If such a row is deleted, it has no dependent rows.

### 4.3 Product

- Hard delete is allowed only if no `sale_items` reference the product. The service checks and returns
  `409 PRODUCT_IN_USE`; `fk_sitem_product` is the backstop.
- If allowed, `fk_stkmov_product ON DELETE CASCADE` removes that product's ledger rows and the product
  row is deleted. This is the only case where the append-only ledger loses rows, and only for a product
  with no sale history.
- Deactivation (`is_active = 0`) is the preferred way to retire a product that has history; public
  exposure of the flag/endpoints is **PENDING DECISION API-04**. Until then, a sold product simply
  cannot be deleted via the API.

### 4.4 Category and expense category

- Product category (`categories`): deleting it is a service transaction that first sets
  `products.category_id = NULL` for that business and category, then deletes the category. Because the
  update touches only `category_id`, the composite FK's `business_id` stays intact and product rows are
  not removed. Do **not** declare `ON DELETE SET NULL` on `fk_products_category` in Oracle — it would
  attempt to null both `category_id` and `business_id`.
- Expense category (`expense_categories`): delete is blocked while any expense references it; returns
  `409 CATEGORY_IN_USE` (the API code is `CATEGORY_IN_USE`; an equivalent backend code such as
  `CATEGORY_IN_USE` must be used consistently). `fk_expenses_category` is NO ACTION.

### 4.5 Sale

There is no sale delete endpoint. Refund transitions `completed → refunded` and restores stock via
`return` movements; the row and its lines remain. Controlled tenant purge (§6) removes sale lines via
`fk_sitem_sale` or explicitly, but stock movements must be removed first because their `reference_id` is
not an FK. Cancelled sales are not deletable through any v1 endpoint.

### 4.6 Expense

Owner/Manager may delete an expense; it is a hard delete of that row. No child rows reference expenses.
No stock or sale effect.

### 4.7 Import job

Jobs are retained as history; there is no delete endpoint. Raw file objects live outside the database
and are removed by the retention job only after a job is terminal (`completed` / `failed`) and its
retention window has elapsed. Deleting a job row is reserved for tenant purge; `stock_movements`
`reference_id` values that pointed to it become unresolvable history and are removed earlier in §6.

### 4.8 Notification and receipt

- Targeted notification (`user_id` not null): delete removes the notification row; receipts cascade.
- Broadcast notification (`user_id` null): delete is a per-caller dismissal. The row remains for
  everyone else; the service upserts a `notification_receipts` row with `read_at` (if missing) and
  `dismissed_at` for the caller. Receipt removal never affects other users.

### 4.9 Assistant conversation / message

Deleting a conversation (owner only) cascades messages through `fk_asstmsg_conv`. Messages are never
individually deleted by an endpoint. Membership removal cascades the owner's conversations.

### 4.10 Audit log

Append-only; no update or delete endpoint. Controlled tenant purge removes rows with the tenant. Actor
account deletion sets `actor_user_id` to NULL. Retention/cleanup is **PENDING DECISION DB-02**.

---

## 5. Special delete paths

### 5.1 Deleting a product category (pseudo-transaction)

```sql
-- :b = resolved business_id, :c = category_id from URL, both bound
UPDATE products
   SET category_id = NULL
 WHERE business_id = :b
   AND category_id = :c;

DELETE FROM categories
 WHERE id = :c
   AND business_id = :b;
```

Both statements run in one transaction. If the category does not exist in `:b`, return `404` before the
update. If any unexpected FK error occurs, roll back and return `409 CONFLICT` without leaking details.

### 5.2 Deleting an unused product (pseudo-transaction)

```sql
-- Lock product row in the tenant, then rely on fk_sitem_product as the final guard
SELECT id FROM products WHERE id = :p AND business_id = :b FOR UPDATE;

-- If the next delete raises ORA-02292 (child record found) -> 409 PRODUCT_IN_USE
DELETE FROM products WHERE id = :p AND business_id = :b;
-- stock_movements rows for :p cascade automatically
```

### 5.3 Accepting an invitation (membership update, not delete)

```sql
-- Lock by token hash; require invited state, expiry in future, email matches
UPDATE business_members
   SET user_id = :new_user_id,
       status = 'active',
       accepted_at = SYSTIMESTAMP,
       invited_email = NULL,
       invite_token_hash = NULL,
       invite_expires_at = NULL
 WHERE invite_token_hash = :hash
   AND status = 'invited'
   AND invite_expires_at > SYSTIMESTAMP
   AND (business_id, LOWER(invited_email)) = (:b, LOWER(:email));
```

The unique key `uq_bm_business_user` prevents attaching a user who is already a member. Endpoints and
token TTL are **PENDING DECISION API-02**.

### 5.4 Removing a member while preserving the last owner

Lock the business's active owner rows `FOR UPDATE`, count them, reject with `409 LAST_OWNER` if removing
or demoting would leave zero, then update/delete inside the same transaction. This is the only reliable
way to serialize two concurrent ownership changes.

---

## 6. Controlled tenant purge (future delete-business flow)

This is the **only** supported order for removing a tenant's data. It is a future operation
(**PENDING DECISION API-05**); do not expose it until approved. Run in one transaction after locking the
`businesses` row `FOR UPDATE`, scope every statement by `business_id = :b`, and abort/roll back on any
unexpected row count or error. External objects (import files, logos, avatars) are deleted after commit.

| Step | Table / action | Why here |
| ---: | --- | --- |
| 1 | `assistant_messages` for `:b` (or rely on next step's cascade) | Leaf children of conversations |
| 2 | `assistant_conversations` for `:b` | References `business_members` + `businesses` |
| 3 | `notification_receipts` for `:b` | References notifications + members |
| 4 | `notifications` for `:b` | Remaining broadcasts; targeted rows may already cascade later |
| 5 | `audit_logs` for `:b` | NO ACTION FK to businesses; keeps history until purge |
| 6 | `sale_items` for `:b` | References sales + products (NO ACTION on product) |
| 7 | `stock_movements` for `:b` | References products (CASCADE), holds polymorphic sale/import ids |
| 8 | `sales` for `:b` | Lines already gone |
| 9 | `expenses` for `:b` | References expense categories |
| 10 | `import_jobs` for `:b` | NO ACTION FK to businesses |
| 11 | `products` for `:b` | Ledger and lines already gone |
| 12 | `categories` for `:b` | Products already gone |
| 13 | `expense_categories` for `:b` | Expenses already gone |
| 14 | `document_sequences` for `:b` | NO ACTION FK |
| 15 | `business_members` for `:b` | Any remaining member-owned rows already removed |
| 16 | `businesses` where `id = :b` | Root after all children |

Notes:

- Users are global and are **not** deleted by tenant purge. Remove orphaned memberships only via this
  purge; user accounts remain for their other businesses.
- File retention: delete object-storage artefacts (import uploads, logo) after the transaction commits.
  A failed external delete is retried; it must not roll back the database purge.
- If legal retention later requires keeping `audit_logs`, delete/archive that table's rows under a
  documented policy instead of dropping them; that would change step 5 and requires an approved change.

---

## 7. Related decisions

| Decision | Relevance to this document |
| --- | --- |
| **DB-01** | Billing tables are not created; no billing relationships exist yet |
| **DB-02** | Audit retention/purge policy and read API |
| **API-01 / API-02 / API-03** | Invited member shape, invitation endpoints/TTL, suspend/reactivate |
| **API-04** | Product deactivate/reactivate vs hard delete |
| **API-05** | Business deactivate/delete/ownership transfer and the purge procedure above |
| **API-06** | Password-reset completion / email verification |
