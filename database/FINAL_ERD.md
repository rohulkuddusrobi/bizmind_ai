# BizMind AI — Final Entity Relationship Diagram

| | |
| --- | --- |
| **Status** | Approved ERD design reference for entities, keys and relationships; Django models and migrations are the sole schema authority |
| **Scope** | 19 domain tables + 1 view; Django framework tables excluded |
| **Engine** | Oracle Database 26ai Free / Autonomous Database, schema `BIZMIND_USER` |
| **Last updated** | 2026-12-26 |

How to read the diagram:

- Attribute types are abbreviated: `varchar` = `VARCHAR2`, `number` = `NUMBER`, `timestamp` =
  `TIMESTAMP WITH TIME ZONE`, `clob` = `CLOB` (JSON where noted). Exact precisions, defaults, checks
  and indexes are in [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md).
- `PK` = primary key column; `FK` = foreign key column. Composite tenant-safe foreign keys are marked
  `(tenant composite)` on the relationship label; both key columns are tagged `FK` on the child.
- Every `business_id` on a tenant table is part of the tenant scope. Except for child tables that are
  covered by composite tenant FKs, `business_id` has a direct FK to `businesses.id` without cascade.
- `businesses` has **no** `ON DELETE CASCADE` to tenant tables. Business removal is a controlled
  application purge; see [`RELATIONSHIP_CONSTRAINTS.md`](./RELATIONSHIP_CONSTRAINTS.md).
- `notifications.user_id` is nullable: `NULL` means a broadcast visible to all active members.
  Per-user read/dismiss state lives in `notification_receipts`.

---

## 1. Complete ERD

```mermaid
erDiagram
    users {
        varchar id PK "UUID"
        varchar full_name "NOT NULL"
        varchar email "NOT NULL, lower-case, unique"
        varchar phone "nullable"
        varchar password_hash "NOT NULL, never plaintext"
        varchar avatar_url "nullable"
        number is_active "0 or 1"
        timestamp email_verified_at "nullable"
        timestamp last_login_at "nullable"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    refresh_tokens {
        varchar id PK "UUID; root id = family_id"
        varchar family_id "NOT NULL; rotation family key"
        varchar user_id FK "NOT NULL to users"
        varchar parent_token_id FK "nullable self reference"
        varchar token_hash "NOT NULL, SHA-256 hex, unique"
        number generation "NOT NULL, starts at 1"
        timestamp expires_at "NOT NULL"
        timestamp used_at "nullable"
        timestamp revoked_at "nullable"
        varchar revoked_reason "nullable enum"
        timestamp created_at "NOT NULL"
    }

    password_reset_tokens {
        varchar id PK "UUID"
        varchar user_id FK "NOT NULL to users"
        varchar token_hash "NOT NULL, SHA-256 hex, unique"
        timestamp expires_at "NOT NULL"
        timestamp used_at "nullable"
        timestamp created_at "NOT NULL"
    }

    businesses {
        varchar id PK "UUID; tenant id"
        varchar name "NOT NULL"
        varchar business_type "NOT NULL enum"
        varchar currency "NOT NULL default BDT"
        varchar timezone "NOT NULL default Asia/Dhaka"
        varchar phone "nullable"
        varchar address "nullable"
        varchar logo_url "nullable"
        varchar invoice_prefix "NOT NULL, uppercase"
        number low_stock_threshold_default "NOT NULL"
        number is_active "0 or 1, internal flag"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    business_members {
        varchar id PK "UUID; also member id for invites"
        varchar business_id FK "NOT NULL to businesses"
        varchar user_id FK "nullable only when invited"
        varchar role "owner, manager, staff, viewer"
        varchar status "active, invited, suspended"
        number is_default "0 or 1"
        varchar invited_email "nullable, lower-case"
        varchar invite_token_hash "nullable, SHA-256 hex"
        timestamp invite_expires_at "nullable"
        varchar invited_by FK "nullable to users"
        timestamp accepted_at "nullable"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    document_sequences {
        varchar business_id PK, FK "to businesses"
        varchar doc_type PK "sale_invoice"
        number last_number "NOT NULL, >= 0"
    }

    categories {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar name "NOT NULL"
        varchar description "nullable"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    products {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar category_id FK "nullable; tenant composite to categories"
        varchar name "NOT NULL"
        varchar sku "NOT NULL, unique per business ignoring case"
        number purchase_price "NOT NULL, money"
        number selling_price "NOT NULL, money"
        number current_stock "NOT NULL, maintained balance"
        number low_stock_threshold "NOT NULL"
        varchar description "nullable"
        number is_active "0 or 1, internal flag"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    sales {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar invoice_number "NOT NULL, unique per business"
        date sale_date "NOT NULL, business-local date"
        varchar customer_name "nullable"
        number total_amount "NOT NULL, money"
        number discount "NOT NULL, money"
        number net_amount "NOT NULL, money"
        varchar payment_method "NOT NULL enum"
        varchar status "completed, pending, refunded, cancelled"
        varchar notes "nullable"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    sale_items {
        varchar id PK "UUID"
        varchar sale_id FK "NOT NULL; tenant composite to sales"
        varchar business_id FK "NOT NULL; tenant composite to sales and products"
        varchar product_id FK "NOT NULL; tenant composite to products"
        varchar product_name "NOT NULL, sale-time snapshot"
        varchar sku "NOT NULL, sale-time snapshot"
        number quantity "NOT NULL, > 0"
        number unit_price "NOT NULL, money"
        number unit_cost "NOT NULL, money, COGS snapshot"
        number line_total "NOT NULL, money"
    }

    stock_movements {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar product_id FK "NOT NULL; tenant composite to products"
        varchar movement_type "in, out, adjustment, sale, return, opening"
        number quantity "NOT NULL; signed only for adjustment"
        number unit_cost "nullable, money"
        varchar reference_type "sale, manual, import, return or null"
        varchar reference_id "UUID or null; polymorphic"
        varchar note "nullable; required for adjustment"
        timestamp occurred_at "NOT NULL"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
    }

    expense_categories {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar name "NOT NULL"
        varchar description "nullable"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    expenses {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar category_id FK "NOT NULL; tenant composite to expense_categories"
        varchar description "NOT NULL"
        number amount "NOT NULL, > 0"
        date expense_date "NOT NULL, business-local date"
        varchar payment_method "NOT NULL enum"
        varchar reference "nullable"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    import_jobs {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar entity_type "products, sales, expenses"
        varchar file_name "NOT NULL"
        varchar file_type "csv, xlsx, xls"
        number file_size_bytes "NOT NULL, > 0"
        varchar storage_key "NOT NULL, private"
        varchar status "uploaded, mapping_required, validated, completed, failed"
        clob column_mapping "nullable JSON"
        varchar duplicate_strategy "nullable: skip, update, fail"
        clob validation_result "nullable JSON"
        number total_rows "NOT NULL"
        number valid_rows "NOT NULL"
        number error_rows "NOT NULL"
        number duplicate_rows "NOT NULL"
        number imported_rows "NOT NULL"
        number skipped_rows "NOT NULL"
        number failed_rows "NOT NULL"
        varchar error_message "nullable"
        varchar created_by FK "nullable to users"
        timestamp created_at "NOT NULL"
        timestamp completed_at "nullable"
    }

    notifications {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar user_id FK "nullable; NULL = broadcast; tenant composite to business_members"
        varchar type "low_stock, out_of_stock, import_completed, report_ready, assistant, system"
        varchar title "NOT NULL"
        varchar message "NOT NULL"
        varchar link "nullable"
        varchar dedupe_key "nullable; throttling key"
        timestamp created_at "NOT NULL"
    }

    notification_receipts {
        varchar notification_id PK, FK "tenant composite to notifications"
        varchar business_id PK, FK "tenant composite; NOT NULL"
        varchar user_id PK, FK "tenant composite to business_members"
        timestamp read_at "nullable"
        timestamp dismissed_at "nullable"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    assistant_conversations {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar user_id FK "NOT NULL; tenant composite to business_members"
        varchar title "NOT NULL"
        varchar language "en or bn"
        timestamp created_at "NOT NULL"
        timestamp updated_at "NOT NULL"
    }

    assistant_messages {
        varchar id PK "UUID"
        varchar conversation_id FK "NOT NULL; tenant composite to assistant_conversations"
        varchar business_id FK "NOT NULL; tenant composite to assistant_conversations"
        varchar role "user, assistant, system"
        clob content "NOT NULL, plain text or light markdown"
        varchar language "en or bn"
        varchar status "complete, pending, failed"
        varchar source "llm, demo, rules or null"
        varchar provider "nullable"
        varchar model "nullable"
        varchar intent "nullable"
        timestamp data_as_of "nullable"
        timestamp created_at "NOT NULL"
    }

    audit_logs {
        varchar id PK "UUID"
        varchar business_id FK "NOT NULL to businesses"
        varchar actor_user_id FK "nullable to users"
        varchar action "NOT NULL"
        varchar entity_type "NOT NULL"
        varchar entity_id "nullable UUID or code"
        varchar summary "nullable"
        clob changes "nullable JSON"
        varchar request_id "nullable"
        varchar ip_address "nullable"
        timestamp created_at "NOT NULL"
    }

    users ||--o{ refresh_tokens : "owns"
    refresh_tokens ||--o{ refresh_tokens : "parent_token_id"
    users ||--o{ password_reset_tokens : "requests"
    users ||--o{ business_members : "has membership"
    users |o--o{ businesses : "created_by"
    users |o--o{ business_members : "invited_by"
    users |o--o{ products : "created_by"
    users |o--o{ sales : "created_by"
    users |o--o{ expenses : "created_by"
    users |o--o{ stock_movements : "created_by"
    users |o--o{ import_jobs : "created_by"
    users |o--o{ audit_logs : "actor"

    businesses ||--|{ business_members : "has members"
    businesses ||--o{ document_sequences : "numbers documents"
    businesses ||--o{ categories : "defines"
    businesses ||--o{ products : "owns catalogue"
    businesses ||--o{ sales : "records"
    businesses ||--o{ expense_categories : "defines"
    businesses ||--o{ expenses : "incurs"
    businesses ||--o{ stock_movements : "tracks"
    businesses ||--o{ import_jobs : "imports"
    businesses ||--o{ notifications : "notifies"
    businesses ||--o{ assistant_conversations : "scopes"
    businesses ||--o{ audit_logs : "audits"

    categories |o--o{ products : "classifies (tenant composite)"
    products ||--o{ sale_items : "sold as (tenant composite, NO ACTION)"
    products ||--o{ stock_movements : "moves (tenant composite, CASCADE)"

    sales ||--|{ sale_items : "contains (tenant composite, CASCADE)"
    expense_categories ||--o{ expenses : "classifies (tenant composite, NO ACTION)"

    business_members |o--o{ notifications : "recipient when not broadcast (tenant composite)"
    notifications ||--o{ notification_receipts : "has read state (tenant composite, CASCADE)"
    business_members ||--o{ notification_receipts : "receipt owner (tenant composite, CASCADE)"

    business_members ||--o{ assistant_conversations : "private owner (tenant composite, CASCADE)"
    assistant_conversations ||--|{ assistant_messages : "contains (tenant composite, CASCADE)"
```

> A conversation row is created together with its first user message by
> `POST /assistant/messages`; the `|{` cardinality expresses that normal lifecycle. A failed provider
> call leaves the user message stored with `status = 'failed'`.

---

## 2. Entity key summary

| Table | Primary key | Tenant / scope key | Important uniqueness |
| --- | --- | --- | --- |
| `users` | `id` | global user | `LOWER(email)` unique |
| `refresh_tokens` | `id` | `user_id` + `family_id` | `token_hash` unique |
| `password_reset_tokens` | `id` | `user_id` | `token_hash` unique |
| `businesses` | `id` | `id` is tenant root | — |
| `business_members` | `id` | `business_id` | `(business_id, user_id)` unique; one pending invite per `(business_id, lower(invited_email))`; one default per user; invite hash unique |
| `document_sequences` | `(business_id, doc_type)` | `business_id` | composite PK |
| `categories` | `id` | `business_id` | `(id, business_id)`; `(business_id, LOWER(name))` |
| `products` | `id` | `business_id` | `(id, business_id)`; `(business_id, UPPER(sku))` |
| `sales` | `id` | `business_id` | `(id, business_id)`; `(business_id, invoice_number)` |
| `sale_items` | `id` | `business_id` | no natural unique; child of sale and product |
| `expense_categories` | `id` | `business_id` | `(id, business_id)`; `(business_id, LOWER(name))` |
| `expenses` | `id` | `business_id` | — |
| `stock_movements` | `id` | `business_id` | ledger row; no natural unique |
| `import_jobs` | `id` | `business_id` | — |
| `notifications` | `id` | `business_id` | `(id, business_id)`; `(business_id, user_id, dedupe_key)` unique when both non-null |
| `notification_receipts` | `(notification_id, user_id)` | `business_id` | one receipt per user per notification |
| `assistant_conversations` | `id` | `business_id` + `user_id` | `(id, business_id)` |
| `assistant_messages` | `id` | `business_id` via conversation | — |
| `audit_logs` | `id` | `business_id` | — |

---

## 3. Composite tenant-safe foreign keys

These are the database-enforced cross-tenant barriers. Full delete rules are in
[`RELATIONSHIP_CONSTRAINTS.md`](./RELATIONSHIP_CONSTRAINTS.md).

| Child column(s) | Parent column(s) | On delete | Purpose |
| --- | --- | --- | --- |
| `products (category_id, business_id)` | `categories (id, business_id)` | NO ACTION | Product category must be in the same business |
| `sale_items (sale_id, business_id)` | `sales (id, business_id)` | CASCADE | Line cannot point at another tenant's sale |
| `sale_items (product_id, business_id)` | `products (id, business_id)` | NO ACTION | Sold product must be in the same business and resists deletion once sold |
| `expenses (category_id, business_id)` | `expense_categories (id, business_id)` | NO ACTION | Expense category must be in the same business |
| `stock_movements (product_id, business_id)` | `products (id, business_id)` | CASCADE | Movement must belong to a product in the same business; purged with product |
| `notifications (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | A targeted recipient must have a membership in that business; broadcast (`user_id IS NULL`) is exempt by NULL semantics |
| `notification_receipts (notification_id, business_id)` | `notifications (id, business_id)` | CASCADE | Receipt must reference a notification in the same business |
| `notification_receipts (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | Receipt owner must have a membership in that business |
| `assistant_conversations (business_id, user_id)` | `business_members (business_id, user_id)` | CASCADE | Conversation owner must be a member of that business |
| `assistant_messages (conversation_id, business_id)` | `assistant_conversations (id, business_id)` | CASCADE | Message cannot point at another tenant's conversation |

All other tenant tables carry `business_id` with a direct FK to `businesses(id)` **without cascade**.
`sale_items`, `assistant_messages` and `notification_receipts` do not need a direct FK to `businesses`
because their composite FKs to tenant parents already guarantee the business exists and matches.

---

## 4. Deferred / not in this ERD

Billing and subscription entities are **not** part of the final v1 ERD. `PROJECT_SPEC.md §7.14`
declares subscriptions, payment gateways and invoice history future scope, and pricing is indicative
(D1). Creating those tables now would silently invent plan limits, billing cycles and provider fields.
**PENDING DECISION DB-01** must be approved before M8 adds any of:

- `plans` — code, name, limits, prices;
- `subscriptions` — business ↔ plan, status, period;
- `billing_invoices` / payment attempts — provider ids, amounts, status.

When approved, add them with the same conventions in this folder and update this ERD, table
specification, changelog and backend handoff in one change set.
