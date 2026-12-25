# BizMind AI — Table Specification

| | |
| --- | --- |
| **Status** | Approved database design reference for tables, columns, constraints and indexes; Django models and migrations are the sole schema authority |
| **Target** | Oracle Database 26ai Free (`FREEPDB1`), schema `BIZMIND_USER`; portable to Autonomous Database |
| **Domain objects** | 19 tables + 1 view. Django framework tables are outside this specification |
| **Conventions** | UUID PKs are application-generated lower-case UUID v4 strings in `VARCHAR2(36)`; all timestamps are `TIMESTAMP WITH TIME ZONE`; `SYSTIMESTAMP` defaults are stored/compared as absolute instants; API serialises UTC |

Terms used in the tables:

- **Null?** — `No` means `NOT NULL`; `Yes` means nullable.
- **FK** — references are listed with the delete action. “NO ACTION” means no `ON DELETE` clause
  (Oracle default): the parent row cannot be deleted while a referencing child exists.
- **Default of `SYSTIMESTAMP`** applies to `created_at`/`updated_at` as specified per column.
- Named constraints and indexes below are the complete expected set of database-enforced objects.
  Application-enforced invariants are noted at the end of each table under **Service rules**.
- Constraint and index names are all ≤ 30 characters.

---

## 1. `users`

**Purpose.** Global account identity for every person using BizMind AI. A user is not owned by a
business; access is granted only through `business_members`. This is the only user table.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | Lower-case UUID v4 |
| `full_name` | `VARCHAR2(120 CHAR)` | No | — | | Trimmed, non-empty |
| `email` | `VARCHAR2(254 CHAR)` | No | — | | Stored trimmed and lower-case; unique case-insensitively via `ux_users_email`; never returned case-changed |
| `phone` | `VARCHAR2(30 CHAR)` | Yes | — | | Display phone |
| `password_hash` | `VARCHAR2(255 CHAR)` | No | — | | Django password hasher output (PBKDF2/Argon2id); never exposed or logged |
| `avatar_url` | `VARCHAR2(500 CHAR)` | Yes | — | | Object-storage URL or CDN URL |
| `is_active` | `NUMBER(1)` | No | `1` | | `0` disables login (`ACCOUNT_DISABLED`) |
| `email_verified_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Reserved for email verification; no v1 endpoint |
| `last_login_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Updated on successful login; internal |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_users_updated_at` |

**Constraints**

- `pk_users` — `PRIMARY KEY (id)`
- `ck_users_active` — `CHECK (is_active IN (0,1))`
- `ck_users_email_lower` — `CHECK (email = LOWER(email))`
- `ck_users_full_name` — `CHECK (LENGTH(TRIM(full_name)) > 0)`

**Indexes**

- `ux_users_email` — `UNIQUE (LOWER(email))`: login lookup and case-insensitive registration guard.

**Service rules.** Lower-case/trim email before insert; password is hashed by Django, never stored in
plaintext. Deleting a user is an administrative operation that must first resolve owned businesses
(ownership transfer or deactivation); no public delete endpoint exists.

---

## 2. `refresh_tokens`

**Purpose.** Rotating refresh-token records grouped into families (one family per login session).
Only the SHA-256 hex hash of the opaque refresh token is stored. Supports rotation, reuse detection,
logout by session and password-change revocation.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID; for the first token of a family, `id = family_id` |
| `family_id` | `VARCHAR2(36)` | No | — | | Rotation family id; same for every token in a session chain. Sent in access-token internal `sid` claim |
| `user_id` | `VARCHAR2(36)` | No | — | FK → `users.id` | `ON DELETE CASCADE` |
| `parent_token_id` | `VARCHAR2(36)` | Yes | — | FK → `refresh_tokens.id` | `ON DELETE SET NULL`; previous token that was rotated into this one |
| `token_hash` | `VARCHAR2(64)` | No | — | | SHA-256 hex of the opaque refresh token; unique |
| `generation` | `NUMBER(5,0)` | No | `1` | | Starts at 1 on login and increments on each rotation |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | No | — | | Must be greater than `created_at` |
| `used_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Set when token is exchanged (rotated) |
| `revoked_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Set when token is rotated, logged out, reused, or password changed |
| `revoked_reason` | `VARCHAR2(20)` | Yes | — | | `rotated`, `logout`, `reuse`, `password_change`, `admin`; paired with `revoked_at` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |

**Constraints**

- `pk_refresh_tokens` — `PRIMARY KEY (id)`
- `uq_refresh_tokens_hash` — `UNIQUE (token_hash)`
- `fk_refresh_tokens_user` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `fk_rt_parent` — `FOREIGN KEY (parent_token_id) REFERENCES refresh_tokens(id) ON DELETE SET NULL`
- `ck_rt_generation` — `CHECK (generation > 0)`
- `ck_rt_revoked` — `CHECK ((revoked_at IS NULL AND revoked_reason IS NULL) OR (revoked_at IS NOT NULL AND revoked_reason IS NOT NULL))`
- `ck_rt_reason` — `CHECK (revoked_reason IS NULL OR revoked_reason IN ('rotated','logout','reuse','password_change','admin'))`
- `ck_rt_expiry` — `CHECK (expires_at > created_at)`

**Indexes**

- `ix_rt_family` — `(family_id, revoked_at)`: family-wide revocation on reuse/logout.
- `ix_rt_user` — `(user_id, expires_at)`: password-change revoke-all and expired-token cleanup.
- `ix_rt_parent` — `(parent_token_id)`: supports the self-referencing FK when old tokens are purged (`ON DELETE SET NULL`).
- `uq_refresh_tokens_hash` also indexes `token_hash` for refresh/logout lookups.

**Service rules.** Refresh flow locks the token row (`SELECT ... FOR UPDATE`), rejects
used/revoked/expired tokens, revokes the entire family when a used/revoked token is presented again,
marks the current token `used_at`/`revoked_at = 'rotated'`, and inserts the next generation with the
same `family_id`. Logout revokes all non-revoked rows in the family named by the access token's `sid`.
Password change revokes all other families for the user. Raw tokens are never stored or logged.

---

## 3. `password_reset_tokens`

**Purpose.** Single-use, time-limited password-reset tokens. Only the hash is stored. Completion
endpoints are **PENDING DECISION API-06**, but the storage is required for the existing
`POST /auth/forgot-password` flow.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `user_id` | `VARCHAR2(36)` | No | — | FK → `users.id` | `ON DELETE CASCADE` |
| `token_hash` | `VARCHAR2(64)` | No | — | | SHA-256 hex; unique |
| `expires_at` | `TIMESTAMP WITH TIME ZONE` | No | — | | Must be greater than `created_at` |
| `used_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Set on successful reset; token is single-use |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |

**Constraints**

- `pk_password_reset_tokens` — `PRIMARY KEY (id)`
- `uq_prt_hash` — `UNIQUE (token_hash)`
- `fk_prt_user` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `ck_prt_expiry` — `CHECK (expires_at > created_at)`

**Indexes**

- `ix_prt_user` — `(user_id, expires_at)`: invalidate previous tokens and cleanup.

**Service rules.** `forgot-password` always returns the same neutral response. Creating a reset
invalidates prior unused tokens for that user (delete or mark unusable). Reset completion marks
`used_at` and revokes refresh-token families.

---

## 4. `businesses`

**Purpose.** Tenant root. Holds business profile, presentation settings, invoice prefix, default
low-stock threshold and internal active flag.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID; tenant id used in every tenant URL |
| `name` | `VARCHAR2(120 CHAR)` | No | — | | Trimmed, non-empty |
| `business_type` | `VARCHAR2(20)` | No | — | | `clothing`, `grocery`, `electronics`, `general_retail`, `other` |
| `currency` | `VARCHAR2(3)` | No | `'BDT'` | | `BDT`, `USD`, `EUR`, `INR`, `PKR`, `LKR`, `NPR`; display currency for all amounts |
| `timezone` | `VARCHAR2(64)` | No | `'Asia/Dhaka'` | | IANA name; validated in service; defines business-local dates/today |
| `phone` | `VARCHAR2(30 CHAR)` | Yes | — | | |
| `address` | `VARCHAR2(400 CHAR)` | Yes | — | | |
| `logo_url` | `VARCHAR2(500 CHAR)` | Yes | — | | Object-storage URL |
| `invoice_prefix` | `VARCHAR2(12)` | No | — | | Uppercase, 1–12 chars; used only for new invoice numbers |
| `low_stock_threshold_default` | `NUMBER(12,0)` | No | `5` | | Default for new products; integer ≥ 0 |
| `is_active` | `NUMBER(1)` | No | `1` | | Internal flag; suspend/deletion semantics **PENDING DECISION API-05** |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_businesses_updated_at` |

**Constraints**

- `pk_businesses` — `PRIMARY KEY (id)`
- `fk_businesses_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_businesses_type` — `CHECK (business_type IN ('clothing','grocery','electronics','general_retail','other'))`
- `ck_businesses_currency` — `CHECK (currency IN ('BDT','USD','EUR','INR','PKR','LKR','NPR'))`
- `ck_businesses_threshold` — `CHECK (low_stock_threshold_default >= 0)`
- `ck_businesses_active` — `CHECK (is_active IN (0,1))`
- `ck_businesses_prefix` — `CHECK (invoice_prefix = UPPER(invoice_prefix) AND LENGTH(invoice_prefix) BETWEEN 1 AND 12)`
- `ck_businesses_tz` — `CHECK (LENGTH(TRIM(timezone)) > 0)`
- `ck_businesses_name` — `CHECK (LENGTH(TRIM(name)) > 0)`

**Indexes.** Only the primary-key index. Business lookup is always by `id`; there is no list-all-
businesses tenant endpoint.

**Service rules.** Creating a business also inserts the creator's active `owner` membership (and
sets `is_default = 1` when it is the user's first active membership) in one transaction. Currency
changes affect presentation only, never conversion of stored amounts. Changing `invoice_prefix` never
rewrites existing `sales.invoice_number` values.

---

## 5. `business_members`

**Purpose.** Membership and invitation table. Links a user to a business with a role and status, or
holds a pending invitation for an email that does not yet have a user account. Also enforces at most
one default business per user and one pending invitation per email per business.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID; also the public member id while invited |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `user_id` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE CASCADE`; NULL only for `status = 'invited'`; NOT NULL for active/suspended |
| `role` | `VARCHAR2(10)` | No | — | | `owner`, `manager`, `staff`, `viewer`; `owner` cannot be invited |
| `status` | `VARCHAR2(10)` | No | `'active'` | | `active`, `invited`, `suspended` |
| `is_default` | `NUMBER(1)` | No | `0` | | 0 only for invited; at most one `1` per user |
| `invited_email` | `VARCHAR2(254 CHAR)` | Yes | — | | Lower-case invite email; required only while invited; cleared on acceptance |
| `invite_token_hash` | `VARCHAR2(64)` | Yes | — | | SHA-256 hex of invitation token; unique when non-null; cleared on acceptance |
| `invite_expires_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Invitation expiry; cleared on acceptance |
| `invited_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL`; owner who issued the invite |
| `accepted_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Set when an invitation is accepted or an existing-user invite is activated; NULL for invited rows |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Membership/invitation creation time; used for ordering `/me/businesses` |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_bm_updated_at` |

**Constraints**

- `pk_business_members` — `PRIMARY KEY (id)`
- `uq_bm_business_user` — `UNIQUE (business_id, user_id)`; Oracle allows multiple NULL `user_id` rows (invitations); also the parent key for the recipient composite FKs on `notifications`, `notification_receipts` and `assistant_conversations`
- `fk_bm_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_bm_user` — `FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE`
- `fk_bm_inviter` — `FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_bm_role` — `CHECK (role IN ('owner','manager','staff','viewer'))`
- `ck_bm_status` — `CHECK (status IN ('active','invited','suspended'))`
- `ck_bm_default` — `CHECK (is_default IN (0,1))`
- `ck_bm_default_active` — `CHECK (is_default = 0 OR status = 'active')`
- `ck_bm_invited_state` — `CHECK ((status = 'invited' AND user_id IS NULL AND invited_email IS NOT NULL AND invite_token_hash IS NOT NULL AND invite_expires_at IS NOT NULL AND accepted_at IS NULL AND is_default = 0 AND role <> 'owner') OR (status IN ('active','suspended') AND user_id IS NOT NULL AND invited_email IS NULL AND invite_token_hash IS NULL AND invite_expires_at IS NULL))`
- `ck_bm_inv_email` — `CHECK (invited_email IS NULL OR invited_email = LOWER(invited_email))`
- `ck_bm_inv_expiry` — `CHECK (invite_expires_at IS NULL OR invite_expires_at > created_at)`

**Indexes**

- `ix_bm_user` — `(user_id, status)`: `GET /me/businesses` and login membership hydration.
- `ux_bm_default` — `UNIQUE (CASE WHEN is_default = 1 THEN user_id END)`: at most one default business per user.
- `ix_bm_business_status` — `(business_id, status)`: active-member fan-out, invitation lists, owner checks.
- `ux_bm_pending_email` — `UNIQUE (business_id, LOWER(CASE WHEN status = 'invited' THEN invited_email END))`: one pending invitation per email per business.
- `ux_bm_invite_hash` — `UNIQUE (invite_token_hash)`: invite-token lookup; multiple NULLs permitted.
- `uq_bm_business_user` supplies the `(business_id, user_id)` lookup path.

**Service rules.** At least one active owner per business is enforced in the membership-change
transaction using row locks; removing/demoting/suspending the last active owner returns
`409 LAST_OWNER`. `owner` cannot be invited or assigned through the members API. Existing user
invites insert an active row (`status='active'`, `user_id` set, invitation fields NULL); non-user
invites insert an invited row and an invitation token. Acceptance requires a non-expired unused hash,
sets `user_id`, `status='active'`, `accepted_at`, and clears the invite fields. Expired invitations are
not accepted; cleanup/re-invite is service logic. See **PENDING DECISION API-01/API-02**.

---

## 6. `document_sequences`

**Purpose.** Per-business, per-document-type monotonic counters. Currently only `sale_invoice`.
Allows invoice numbers such as `NT-202612-0042` without races.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `business_id` | `VARCHAR2(36)` | No | — | PK, FK → `businesses.id` | NO ACTION; first part of composite PK |
| `doc_type` | `VARCHAR2(20)` | No | — | PK | Currently only `sale_invoice` |
| `last_number` | `NUMBER(12,0)` | No | `0` | | Last allocated integer; ≥ 0 |

**Constraints**

- `pk_document_sequences` — `PRIMARY KEY (business_id, doc_type)`
- `fk_docseq_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `ck_docseq_type` — `CHECK (doc_type IN ('sale_invoice'))`
- `ck_docseq_number` — `CHECK (last_number >= 0)`

**Indexes.** Primary-key index on `(business_id, doc_type)` only.

**Service rules.** Allocate in the sale transaction:
`SELECT last_number ... FOR UPDATE`, increment, format `{invoice_prefix}-{YYYYMM}-{LPAD(seq, 4, '0')}`
(the month is the business-local `sale_date` month). If no row exists, create it safely (handle
concurrent insert) before locking. `uq_sales_invoice` is the final uniqueness guard. No `updated_at`
column: the row is a counter, not a user-edited entity.

---

## 7. `categories`

**Purpose.** Product categories per business. Deletion uncategorises products (application
transaction), it does not delete products.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `name` | `VARCHAR2(80 CHAR)` | No | — | | Trimmed, non-empty; case-insensitively unique per business |
| `description` | `VARCHAR2(400 CHAR)` | Yes | — | | |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_categories_updated_at` |

**Constraints**

- `pk_categories` — `PRIMARY KEY (id)`
- `uq_cat_tenant` — `UNIQUE (id, business_id)`; target of `fk_products_category`
- `fk_categories_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `ck_categories_name` — `CHECK (LENGTH(TRIM(name)) > 0)`

**Indexes**

- `ux_categories_name` — `UNIQUE (business_id, LOWER(name))`: duplicate-name guard.
- `ix_categories_business` — `(business_id, name)`: list sorted by name and product counts by category.

**Service rules.** Delete in one transaction: `UPDATE products SET category_id = NULL WHERE business_id = :b AND category_id = :c`, then `DELETE FROM categories WHERE id = :c AND business_id = :b`. Do not use a composite `ON DELETE SET NULL`. `product_count` is a read-only aggregate (`COUNT` of active/inactive products joined on business and category), never stored.

---

## 8. `products`

**Purpose.** Tenant product catalogue with selling/purchase prices and the maintained stock balance.
Stock changes go through `stock_movements`, never through a direct PATCH of `current_stock`.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `category_id` | `VARCHAR2(36)` | Yes | — | FK → `categories (id, business_id)` | Tenant composite, NO ACTION; `NULL` = uncategorised |
| `name` | `VARCHAR2(160 CHAR)` | No | — | | Trimmed, non-empty |
| `sku` | `VARCHAR2(64 CHAR)` | No | — | | Trimmed, non-empty; unique per business ignoring case |
| `purchase_price` | `NUMBER(12,2)` | No | `0` | | Money ≥ 0; COGS and stock-value cost basis |
| `selling_price` | `NUMBER(12,2)` | No | `0` | | Money ≥ 0; default unit price for new sales |
| `current_stock` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0; maintained balance, not derived on read |
| `low_stock_threshold` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `description` | `VARCHAR2(1000 CHAR)` | Yes | — | | |
| `is_active` | `NUMBER(1)` | No | `1` | | Internal flag; 0 hides from active lists/stock/new sales; history stays. Public exposure **PENDING DECISION API-04** |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_products_updated_at` |

**Constraints**

- `pk_products` — `PRIMARY KEY (id)`
- `uq_products_tenant` — `UNIQUE (id, business_id)`; parent key for `fk_sitem_product` and `fk_stkmov_product`
- `fk_products_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_products_category` — `FOREIGN KEY (category_id, business_id) REFERENCES categories(id, business_id)` (NO ACTION)
- `fk_products_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_products_purchase` — `CHECK (purchase_price >= 0)`
- `ck_products_selling` — `CHECK (selling_price >= 0)`
- `ck_products_stock` — `CHECK (current_stock >= 0)`
- `ck_products_threshold` — `CHECK (low_stock_threshold >= 0)`
- `ck_products_active` — `CHECK (is_active IN (0,1))`
- `ck_products_identity` — `CHECK (LENGTH(TRIM(name)) > 0 AND LENGTH(TRIM(sku)) > 0)`

**Indexes**

- `ux_products_sku` — `UNIQUE (business_id, UPPER(sku))`: duplicate-SKU guard and SKU lookup.
- `ix_products_created` — `(business_id, is_active, created_at DESC)`: default product list sort `-created_at`.
- `ix_products_name` — `(business_id, is_active, name)`: `sort=name` / `-name`.
- `ix_products_category` — `(business_id, category_id)`: category filter, category product counts, category delete update.
- `ix_products_stock` — `(business_id, is_active, current_stock)`: stock sort, out-of-stock filtering, inventory summaries.
- `ix_products_selling` — `(business_id, is_active, selling_price)`: price sort.
- `uq_products_tenant` supplies the `(id, business_id)` lookup.

**Service rules.** Creating with `current_stock > 0` inserts an `opening` movement in the same
transaction (reference usually `NULL`, or `import` + import job id when created by an import). PATCH
must reject `current_stock`. Deletion is allowed only when no `sale_items` reference the product
(application returns `409 PRODUCT_IN_USE`); the database enforces the same restriction through
`fk_sitem_product`. On allowed deletion, `fk_stkmov_product ON DELETE CASCADE` removes that product's
ledger rows. Stock-status filtering uses the derived rule (`v_product_stock_status`).

---

## 9. `sales`

**Purpose.** Sale header with invoice number, business-local date, totals, payment method and status.
Line items live in `sale_items`. Only `completed` sales affect stock and revenue.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `invoice_number` | `VARCHAR2(40)` | No | — | | Unique per business; immutable once created |
| `sale_date` | `DATE` | No | — | | Business-local calendar date, midnight (`TRUNC`) |
| `customer_name` | `VARCHAR2(160 CHAR)` | Yes | — | | Optional walk-in name |
| `total_amount` | `NUMBER(12,2)` | No | `0` | | Sum of line totals before discount; money ≥ 0 |
| `discount` | `NUMBER(12,2)` | No | `0` | | Money ≥ 0 and ≤ `total_amount` |
| `net_amount` | `NUMBER(12,2)` | No | `0` | | Money ≥ 0; must equal `total_amount - discount` |
| `payment_method` | `VARCHAR2(20)` | No | — | | `cash`, `card`, `mobile_banking`, `bank_transfer`, `other` |
| `status` | `VARCHAR2(12)` | No | `'completed'` | | `completed`, `pending`, `refunded`, `cancelled` |
| `notes` | `VARCHAR2(1000 CHAR)` | Yes | — | | |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL`; cashier/recorder |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_sales_updated_at`; refund updates it |

**Constraints**

- `pk_sales` — `PRIMARY KEY (id)`
- `uq_sales_tenant` — `UNIQUE (id, business_id)`; parent key for `fk_sitem_sale`
- `uq_sales_invoice` — `UNIQUE (business_id, invoice_number)`
- `fk_sales_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_sales_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_sales_date` — `CHECK (sale_date = TRUNC(sale_date))`
- `ck_sales_total` — `CHECK (total_amount >= 0)`
- `ck_sales_discount` — `CHECK (discount >= 0 AND discount <= total_amount)`
- `ck_sales_net` — `CHECK (net_amount >= 0)`
- `ck_sales_net_formula` — `CHECK (net_amount = total_amount - discount)`
- `ck_sales_payment` — `CHECK (payment_method IN ('cash','card','mobile_banking','bank_transfer','other'))`
- `ck_sales_status` — `CHECK (status IN ('completed','pending','refunded','cancelled'))`

**Indexes**

- `ix_sales_list` — `(business_id, sale_date DESC, created_at DESC)`: sales list default sort and date-range scans; recent transactions.
- `ix_sales_status_date` — `(business_id, status, sale_date, net_amount)`: status filter, completed-sales revenue aggregates (index-only eligible).
- `ix_sales_payment_date` — `(business_id, payment_method, sale_date)`: payment-method filter and summaries.
- `uq_sales_invoice` supplies invoice-number lookup.

**Service rules.** Sale creation and refund are fully transactional (see `DATABASE_ARCHITECTURE.md §6`).
`sale_date` defaults to today in the business timezone and may not be in the future. `total_amount`
must equal `SUM(sale_items.line_total)`; this is checked in the sale transaction because it spans
rows. Only `completed` sales deduct stock; refund only transitions `completed -> refunded` and
restores stock once. `cancelled` is reserved for a future void operation. No sale delete endpoint.

---

## 10. `sale_items`

**Purpose.** Immutable sale lines with product name, SKU, unit price and unit cost snapshots. These
snapshots keep history and COGS stable when products are edited later.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `sale_id` | `VARCHAR2(36)` | No | — | FK → `sales (id, business_id)` | Tenant composite, `ON DELETE CASCADE`; part of `fk_sitem_sale` |
| `business_id` | `VARCHAR2(36)` | No | — | FK (composite) | Part of both `fk_sitem_sale` and `fk_sitem_product`; no standalone FK needed |
| `product_id` | `VARCHAR2(36)` | No | — | FK → `products (id, business_id)` | Tenant composite, NO ACTION; blocks deleting sold products |
| `product_name` | `VARCHAR2(160 CHAR)` | No | — | | Snapshot at sale time; non-empty |
| `sku` | `VARCHAR2(64 CHAR)` | No | — | | Snapshot at sale time; non-empty |
| `quantity` | `NUMBER(12,0)` | No | — | | Integer > 0 |
| `unit_price` | `NUMBER(12,2)` | No | — | | Actual charged price per unit; ≥ 0 |
| `unit_cost` | `NUMBER(12,2)` | No | — | | Product `purchase_price` at sale time; ≥ 0; COGS basis |
| `line_total` | `NUMBER(12,2)` | No | — | | `quantity * unit_price`; ≥ 0 |

**Constraints**

- `pk_sale_items` — `PRIMARY KEY (id)`
- `fk_sitem_sale` — `FOREIGN KEY (sale_id, business_id) REFERENCES sales(id, business_id) ON DELETE CASCADE`
- `fk_sitem_product` — `FOREIGN KEY (product_id, business_id) REFERENCES products(id, business_id)` (NO ACTION)
- `ck_sitem_qty` — `CHECK (quantity > 0)`
- `ck_sitem_price` — `CHECK (unit_price >= 0)`
- `ck_sitem_cost` — `CHECK (unit_cost >= 0)`
- `ck_sitem_line` — `CHECK (line_total >= 0)`
- `ck_sitem_line_calc` — `CHECK (line_total = quantity * unit_price)`
- `ck_sitem_identity` — `CHECK (LENGTH(TRIM(product_name)) > 0 AND LENGTH(TRIM(sku)) > 0)`

**Indexes**

- `ix_sitem_sale` — `(sale_id, business_id)`: sale detail retrieval and FK delete/update support.
- `ix_sitem_product` — `(business_id, product_id)`: top products, product performance, product-in-use checks.

**Service rules.** Items are inserted only with their sale and never updated after creation; no
PATCH endpoint. The same `product_id` may appear on multiple lines of one sale if prices differ.
`product_name`, `sku`, `unit_price`, `unit_cost` are copied server-side from the product at sale
time; `unit_price` may be overridden by the request; `unit_cost` is never client-supplied.

## 11. `expense_categories`

**Purpose.** Tenant-scoped categories for expenses. Referenced categories cannot be deleted; no
cascade or nulling.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `name` | `VARCHAR2(80 CHAR)` | No | — | | Trimmed, non-empty; case-insensitively unique per business |
| `description` | `VARCHAR2(400 CHAR)` | Yes | — | | |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_expcat_updated_at` |

**Constraints**

- `pk_expense_categories` — `PRIMARY KEY (id)`
- `uq_expcat_tenant` — `UNIQUE (id, business_id)`; target of `fk_expenses_category`
- `fk_expcat_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `ck_expcat_name` — `CHECK (LENGTH(TRIM(name)) > 0)`

**Indexes**

- `ux_expcat_name` — `UNIQUE (business_id, LOWER(name))`: duplicate-name guard.
- `ix_expcat_business` — `(business_id, name)`: list sorted by name.

**Service rules.** Deleting a category is allowed only when no `expenses` row references it
(`409 CATEGORY_IN_USE`); the composite FK `fk_expenses_category` is the database backstop.
`expense_count` is a read-only aggregate.

---

## 12. `expenses`

**Purpose.** Tenant expenses with a business-local date, positive amount, payment method and optional
reference. Feeds expense summaries, dashboard KPIs and reports.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `category_id` | `VARCHAR2(36)` | No | — | FK → `expense_categories (id, business_id)` | Tenant composite, NO ACTION |
| `description` | `VARCHAR2(300 CHAR)` | No | — | | Trimmed, non-empty |
| `amount` | `NUMBER(12,2)` | No | — | | Money > 0 |
| `expense_date` | `DATE` | No | — | | Business-local date, midnight (`TRUNC`) |
| `payment_method` | `VARCHAR2(20)` | No | — | | `cash`, `card`, `mobile_banking`, `bank_transfer`, `other` |
| `reference` | `VARCHAR2(100 CHAR)` | Yes | — | | Invoice/receipt reference |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_expenses_updated_at` |

**Constraints**

- `pk_expenses` — `PRIMARY KEY (id)`
- `fk_expenses_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_expenses_category` — `FOREIGN KEY (category_id, business_id) REFERENCES expense_categories(id, business_id)` (NO ACTION)
- `fk_expenses_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_expenses_amount` — `CHECK (amount > 0)`
- `ck_expenses_date` — `CHECK (expense_date = TRUNC(expense_date))`
- `ck_expenses_payment` — `CHECK (payment_method IN ('cash','card','mobile_banking','bank_transfer','other'))`
- `ck_expenses_desc` — `CHECK (LENGTH(TRIM(description)) > 0)`

**Indexes**

- `ix_expenses_list` — `(business_id, expense_date DESC, created_at DESC)`: list default sort and date range.
- `ix_expenses_category` — `(business_id, category_id, expense_date)`: category filter/breakdown, category-in-use guard.
- `ix_expenses_payment` — `(business_id, payment_method, expense_date)`: payment-method filter.

**Service rules.** `category_id` must belong to the same business; the composite FK enforces it.
`expense_date` may not be in the future (service validation). Deleting an expense is allowed for roles
with `expenses:manage`; no stock or sales impact. Monthly summary series are computed, never stored.

---

## 13. `stock_movements`

**Purpose.** Append-only inventory ledger. Every stock change is one row with a signed or positive
quantity, optional cost and reference. `products.current_stock` is updated in the same transaction.
For the application the ledger is immutable: corrections are new counter-movements. The only row
deletion is the documented product hard-delete cascade.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `product_id` | `VARCHAR2(36)` | No | — | FK → `products (id, business_id)` | Tenant composite, `ON DELETE CASCADE` (only when product with no sale history is hard-deleted) |
| `movement_type` | `VARCHAR2(12)` | No | — | | `in`, `out`, `adjustment`, `sale`, `return`, `opening` |
| `quantity` | `NUMBER(12,0)` | No | — | | Integer. `> 0` for all types except `adjustment`, which is a signed non-zero delta |
| `unit_cost` | `NUMBER(12,2)` | Yes | — | | Money ≥ 0 when non-null; purchase cost for `in` when supplied |
| `reference_type` | `VARCHAR2(10)` | Yes | — | | `sale`, `manual`, `import`, `return` or NULL; rules in `ck_stkmov_ref` |
| `reference_id` | `VARCHAR2(36)` | Yes | — | | Polymorphic UUID: sale id for `sale`/`return`, import job id for `import`, NULL for `manual`/empty |
| `note` | `VARCHAR2(400 CHAR)` | Yes | — | | Required for `adjustment`, optional otherwise |
| `occurred_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Business event time; service rejects future values |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL`; NULL for system/import if no actor |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |

**Constraints**

- `pk_stock_movements` — `PRIMARY KEY (id)`
- `fk_stkmov_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_stkmov_product` — `FOREIGN KEY (product_id, business_id) REFERENCES products(id, business_id) ON DELETE CASCADE`
- `fk_stkmov_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_stkmov_type` — `CHECK (movement_type IN ('in','out','adjustment','sale','return','opening'))`
- `ck_stkmov_qty` — `CHECK ((movement_type = 'adjustment' AND quantity <> 0) OR (movement_type <> 'adjustment' AND quantity > 0))`
- `ck_stkmov_cost` — `CHECK (unit_cost IS NULL OR unit_cost >= 0)`
- `ck_stkmov_ref` — `CHECK ((movement_type IN ('sale','return') AND reference_type = movement_type AND reference_id IS NOT NULL) OR (movement_type IN ('in','out','adjustment','opening') AND ((reference_type IS NULL AND reference_id IS NULL) OR (reference_type = 'manual' AND reference_id IS NULL) OR (reference_type = 'import' AND reference_id IS NOT NULL))))`
- `ck_stkmov_note` — `CHECK (movement_type <> 'adjustment' OR (note IS NOT NULL AND LENGTH(TRIM(note)) > 0))`

**Indexes**

- `ix_stkmov_product` — `(business_id, product_id, occurred_at DESC)`: product movement history, reconciliation by product.
- `ix_stkmov_business` — `(business_id, occurred_at DESC)`: full ledger list, date-range list, tenant reconciliation.
- `ix_stkmov_ref` — `(business_id, reference_type, reference_id)`: sale refund lookups and import traceability.

**Service rules.** Manual API movements accept only `in`, `out`, `adjustment`; `sale`, `return` and
`opening` are system-created. `out` and negative `adjustment` must not take stock below zero (lock the
product row first). Every inserted movement must update `products.current_stock` in the same
transaction. `adjustment` requires a note. Date filters on `occurred_at` convert business-local dates
to UTC half-open bounds. No UPDATE/DELETE method for movements exists in the application.

---

## 14. `import_jobs`

**Purpose.** One uploaded CSV/XLSX import job: source file metadata, lifecycle status, mapping,
duplicate strategy, validation JSON and row counts. Target rows are written to the normal business
tables only during commit.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `entity_type` | `VARCHAR2(12)` | No | — | | `products`, `sales`, `expenses` |
| `file_name` | `VARCHAR2(255 CHAR)` | No | — | | Original client filename, display only; non-empty |
| `file_type` | `VARCHAR2(5)` | No | — | | `csv`, `xlsx`, `xls` |
| `file_size_bytes` | `NUMBER(12,0)` | No | — | | Integer > 0; service enforces max 10 MB |
| `storage_key` | `VARCHAR2(500 CHAR)` | No | — | | Private object-storage key; never returned by API or logged; non-empty |
| `status` | `VARCHAR2(20)` | No | `'uploaded'` | | `uploaded`, `mapping_required`, `validated`, `completed`, `failed` |
| `column_mapping` | `CLOB` | Yes | — | | JSON `ImportColumnMapping`; `IS JSON` check |
| `duplicate_strategy` | `VARCHAR2(10)` | Yes | — | | `skip`, `update`, `fail`; set at validate/commit |
| `validation_result` | `CLOB` | Yes | — | | JSON: `{status, summary, issues, duplicates, rows}`; `IS JSON` check |
| `total_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `valid_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `error_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `duplicate_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `imported_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `skipped_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `failed_rows` | `NUMBER(12,0)` | No | `0` | | Integer ≥ 0 |
| `error_message` | `VARCHAR2(1000 CHAR)` | Yes | — | | Safe summary of a failed job/upload; never stack traces |
| `created_by` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `completed_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Set when a commit finishes as `completed` or `failed` |

**Constraints**

- `pk_import_jobs` — `PRIMARY KEY (id)`
- `fk_impjob_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_impjob_creator` — `FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL`
- `ck_impjob_entity` — `CHECK (entity_type IN ('products','sales','expenses'))`
- `ck_impjob_file_type` — `CHECK (file_type IN ('csv','xlsx','xls'))`
- `ck_impjob_status` — `CHECK (status IN ('uploaded','mapping_required','validated','completed','failed'))`
- `ck_impjob_strategy` — `CHECK (duplicate_strategy IS NULL OR duplicate_strategy IN ('skip','update','fail'))`
- `ck_impjob_size` — `CHECK (file_size_bytes > 0)`
- `ck_impjob_counts` — `CHECK (total_rows >= 0 AND valid_rows >= 0 AND error_rows >= 0 AND duplicate_rows >= 0 AND imported_rows >= 0 AND skipped_rows >= 0 AND failed_rows >= 0)`
- `ck_impjob_names` — `CHECK (LENGTH(TRIM(file_name)) > 0 AND LENGTH(TRIM(storage_key)) > 0)`
- `ck_impjob_mapping_json` — `CHECK (column_mapping IS JSON)`
- `ck_impjob_validation_json` — `CHECK (validation_result IS JSON)`

**Indexes**

- `ix_impjob_history` — `(business_id, created_at DESC)`: import history list.
- `ix_impjob_status` — `(business_id, status, created_at DESC)`: history filtered by status.

**Service rules.** Upload creates a job (`uploaded`), parses headers and moves it to
`mapping_required` (or `failed` for invalid/empty files without leaving a partial job). Preview reads
the stored file; it is not persisted in the row. Validate stores `column_mapping`, `validation_result`
and counts, and sets `validated` only if at least one row is valid; otherwise `failed`. Commit locks
the job (`FOR UPDATE`), requires `validated`, re-validates with the submitted mapping, applies
writes in one transaction, updates counts and sets `completed`/`failed` plus `completed_at`. A
`completed` job cannot be committed again. Raw file retention is an operational job; do not delete a
file while its job is not completed/failed.

---

## 15. `notifications`

**Purpose.** Tenant notices addressed either to one member (`user_id` NOT NULL) or broadcast to all
active members (`user_id IS NULL`). Read/dismiss state is not stored here; see
`notification_receipts`. `dedupe_key` throttles per-recipient event notifications (e.g. low stock).

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `user_id` | `VARCHAR2(36)` | Yes | — | FK → `business_members (business_id, user_id)` | Tenant composite, `ON DELETE CASCADE`; NULL = broadcast; when NULL the composite FK is not enforced (Oracle NULL semantics) |
| `type` | `VARCHAR2(20)` | No | — | | `low_stock`, `out_of_stock`, `import_completed`, `report_ready`, `assistant`, `system` |
| `title` | `VARCHAR2(160 CHAR)` | No | — | | Non-empty |
| `message` | `VARCHAR2(1000 CHAR)` | No | — | | Non-empty |
| `link` | `VARCHAR2(255 CHAR)` | Yes | — | | In-app route, e.g. `/dashboard/inventory`; service validates internal path |
| `dedupe_key` | `VARCHAR2(200 CHAR)` | Yes | — | | Throttle key; non-blank when present. Recommended `{type}:{product_id}:{YYYY-MM-DD}` (business-local date) |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |

**Constraints**

- `pk_notifications` — `PRIMARY KEY (id)`
- `uq_notif_tenant` — `UNIQUE (id, business_id)`; target of `fk_notifrcpt_notification`
- `fk_notif_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_notif_member` — `FOREIGN KEY (business_id, user_id) REFERENCES business_members(business_id, user_id) ON DELETE CASCADE`
- `ck_notif_type` — `CHECK (type IN ('low_stock','out_of_stock','import_completed','report_ready','assistant','system'))`
- `ck_notif_title` — `CHECK (LENGTH(TRIM(title)) > 0)`
- `ck_notif_message` — `CHECK (LENGTH(TRIM(message)) > 0)`
- `ck_notif_dedupe` — `CHECK (dedupe_key IS NULL OR LENGTH(TRIM(dedupe_key)) > 0)`

**Indexes**

- `ix_notif_inbox` — `(business_id, user_id, created_at DESC)`: targeted inbox and badge.
- `ix_notif_broadcast` — `(business_id, created_at DESC)`: broadcast notices for a tenant.
- `ux_notif_dedupe` — `UNIQUE (business_id, user_id, dedupe_key)`: at most one notification per recipient per key; broadcast rows (NULL `user_id`) are not blocked, and multiple NULL `dedupe_key` rows are allowed.
- `uq_notif_tenant` supplies `(id, business_id)`.

**Service rules.** Low/out-of-stock notifications fan out one targeted row per active member who has
`notifications:view`, with the same `dedupe_key` for that business-local day; duplicate insert is
skipped. Broadcast notices are reserved for `system`/announcement use; no v1 endpoint creates them.
Deleting a targeted notification deletes the row (receipts cascade). Deleting a visible broadcast
does not remove the row; the service records a dismissed receipt for the caller. `link` is validated
as an internal path so it cannot become an open redirect.

---

## 16. `notification_receipts`

**Purpose.** Per-user, per-notification read and dismiss state. This is what makes broadcast notices
correct: each member reads/dismisses independently, and a member's read state never changes another
member's view. Only created when a user first reads or dismisses a visible notice.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `notification_id` | `VARCHAR2(36)` | No | — | PK, FK → `notifications (id, business_id)` | Tenant composite, `ON DELETE CASCADE`; first PK column |
| `business_id` | `VARCHAR2(36)` | No | — | PK, FK (composite) | Part of both composite FKs; second PK column; no standalone FK |
| `user_id` | `VARCHAR2(36)` | No | — | PK, FK → `business_members (business_id, user_id)` | Tenant composite, `ON DELETE CASCADE`; third PK column |
| `read_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | When the user marked it read |
| `dismissed_at` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | When the user removed it from their own list; requires `read_at` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Receipt creation time |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_notifrcpt_updated_at` |

**Constraints**

- `pk_notifrcpt` — `PRIMARY KEY (notification_id, business_id, user_id)`
- `fk_notifrcpt_notification` — `FOREIGN KEY (notification_id, business_id) REFERENCES notifications(id, business_id) ON DELETE CASCADE`
- `fk_notifrcpt_member` — `FOREIGN KEY (business_id, user_id) REFERENCES business_members(business_id, user_id) ON DELETE CASCADE`
- `ck_notifrcpt_dismiss` — `CHECK (dismissed_at IS NULL OR read_at IS NOT NULL)`

**Indexes**

- Primary-key index `(notification_id, business_id, user_id)`: receipt lookup for a notification/caller pair inside a tenant.
- `ix_notifrcpt_user` — `(business_id, user_id, dismissed_at)`: receipts by caller, cleanup, and visibility helpers.

**Service rules.** A receipt may be created only for a notification visible to the caller:
`notification.business_id = :b AND (notification.user_id = :u OR notification.user_id IS NULL)`.
`markRead` upserts with `read_at = NVL(read_at, SYSTIMESTAMP)` and returns `read_at`. `read-all`
inserts missing receipts for all visible, non-dismissed notices and returns the count that changed
from unread to read. Delete on a targeted notice deletes the notification row; on a broadcast it
upserts `dismissed_at` (and `read_at` if missing). The database does not enforce that `user_id` is the
targeted recipient for targeted notices; the visibility check above is mandatory in the service.

## 17. `assistant_conversations`

**Purpose.** Private AI-assistant conversation owned by one member inside one business. Conversation
ownership is `(business_id, user_id)`; other members of the same business cannot read it.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION |
| `user_id` | `VARCHAR2(36)` | No | — | FK → `business_members (business_id, user_id)` | Tenant composite, `ON DELETE CASCADE`; always the authenticated caller |
| `title` | `VARCHAR2(160 CHAR)` | No | — | | Short title derived from the first message or set by service; non-empty |
| `language` | `VARCHAR2(2)` | No | `'en'` | | `en`, `bn` |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Also set by `trg_asstconv_updated_at`; bumped when a message is added |

**Constraints**

- `pk_asstconv` — `PRIMARY KEY (id)`
- `uq_asstconv_tenant` — `UNIQUE (id, business_id)`; target of `fk_asstmsg_conv`
- `fk_asstconv_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_asstconv_member` — `FOREIGN KEY (business_id, user_id) REFERENCES business_members(business_id, user_id) ON DELETE CASCADE`
- `ck_asstconv_lang` — `CHECK (language IN ('en','bn'))`
- `ck_asstconv_title` — `CHECK (LENGTH(TRIM(title)) > 0)`

**Indexes**

- `ix_asstconv_list` — `(business_id, user_id, updated_at DESC)`: own conversation list, newest first, and search by title in service.
- `uq_asstconv_tenant` supplies `(id, business_id)`.

**Service rules.** `user_id` is taken from the authenticated membership, never from the request body.
Every read/delete first scopes by `business_id = :b AND user_id = :caller AND id = :id`; the FK only
guarantees the owner is a member of that business, not that the caller is the owner. Deleting a
conversation is allowed for its owner and cascades messages. The service may bump `updated_at` when a
message is appended.

---

## 18. `assistant_messages`

**Purpose.** Ordered messages inside an assistant conversation, with optional LLM provenance metadata
flattened into columns. `suggested_follow_ups` is ephemeral (returned with the reply only) and is not stored.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `conversation_id` | `VARCHAR2(36)` | No | — | FK → `assistant_conversations (id, business_id)` | Tenant composite, `ON DELETE CASCADE` |
| `business_id` | `VARCHAR2(36)` | No | — | FK (composite only) | Denormalised tenant key; part of `fk_asstmsg_conv` |
| `role` | `VARCHAR2(10)` | No | — | | `user`, `assistant`, `system` |
| `content` | `CLOB` | No | — | | Plain text or light markdown; non-empty |
| `language` | `VARCHAR2(2)` | No | — | | `en`, `bn` |
| `status` | `VARCHAR2(10)` | No | — | | `complete`, `pending`, `failed` |
| `source` | `VARCHAR2(10)` | Yes | — | | `llm`, `demo`, `rules`, or NULL for user/system messages |
| `provider` | `VARCHAR2(60)` | Yes | — | | LLM provider identifier when `source = 'llm'`; internal metadata |
| `model` | `VARCHAR2(120)` | Yes | — | | Model name/version; internal metadata |
| `intent` | `VARCHAR2(60)` | Yes | — | | Classified business intent; internal metadata |
| `data_as_of` | `TIMESTAMP WITH TIME ZONE` | Yes | — | | Time of the business snapshot used for the reply |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Ordering key inside a conversation |

**Constraints**

- `pk_assistant_messages` — `PRIMARY KEY (id)`
- `fk_asstmsg_conv` — `FOREIGN KEY (conversation_id, business_id) REFERENCES assistant_conversations(id, business_id) ON DELETE CASCADE`
- `ck_asstmsg_role` — `CHECK (role IN ('user','assistant','system'))`
- `ck_asstmsg_lang` — `CHECK (language IN ('en','bn'))`
- `ck_asstmsg_status` — `CHECK (status IN ('complete','pending','failed'))`
- `ck_asstmsg_source` — `CHECK (source IS NULL OR source IN ('llm','demo','rules'))`
- `ck_asstmsg_content` — `CHECK (LENGTH(content) > 0)`

**Indexes**

- `ix_asstmsg_conv` — `(conversation_id, business_id, created_at)`: ordered message retrieval and FK-cascade support.

**Service rules.** Messages are written only by the send-message pipeline, after the caller's ownership of
the conversation has been checked. `id`, `created_at`, `provider`, `model`, `intent`, `data_as_of` and
`status` are server-controlled. When the AI provider fails (`503 AI_PROVIDER_UNAVAILABLE`), the stored
**user message** keeps `status = 'failed'` and **no assistant message is inserted**; a later successful
reply writes the assistant row with `status = 'complete'`. Raw provider prompts/secrets are never stored.
Ties on `created_at` are broken by `id` (or insertion order) so deterministic ordering is preserved.

---

## 19. `audit_logs`

**Purpose.** Append-only tenant audit trail for sensitive operations. Included now so M8 does not
require a schema redesign; instrumentation, retention and any read API are **PENDING DECISION DB-02**.

| Column | Oracle type | Null? | Default | Key / references | Constraints and notes |
| --- | --- | --- | --- | --- | --- |
| `id` | `VARCHAR2(36)` | No | — | PK | UUID |
| `business_id` | `VARCHAR2(36)` | No | — | FK → `businesses.id` | NO ACTION; always the resolved tenant |
| `actor_user_id` | `VARCHAR2(36)` | Yes | — | FK → `users.id` | `ON DELETE SET NULL`; historical actor, not necessarily a current member |
| `action` | `VARCHAR2(80)` | No | — | | Dotted action code, e.g. `member.role_changed`, `sale.refunded`, `import.committed`; non-empty |
| `entity_type` | `VARCHAR2(40)` | No | — | | Affected entity name, e.g. `product`, `sale`, `member`; non-empty |
| `entity_id` | `VARCHAR2(36)` | Yes | — | | UUID of the affected entity when applicable; no FK (polymorphic, history survives deletion) |
| `summary` | `VARCHAR2(500 CHAR)` | Yes | — | | Human-readable one-line summary; no secrets or sensitive payloads |
| `changes` | `CLOB` | Yes | — | | JSON document `{before?, after?}` or changed-fields object; `IS JSON` check |
| `request_id` | `VARCHAR2(64)` | Yes | — | | Correlation id from request middleware; non-blank when present |
| `ip_address` | `VARCHAR2(45)` | Yes | — | | Caller IPv4/IPv6 address (max 45 chars); non-blank when present |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | No | `SYSTIMESTAMP` | | Append time |

**Constraints**

- `pk_audit_logs` — `PRIMARY KEY (id)`
- `fk_audit_business` — `FOREIGN KEY (business_id) REFERENCES businesses(id)` (NO ACTION)
- `fk_audit_actor` — `FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL`
- `ck_audit_action` — `CHECK (LENGTH(TRIM(action)) > 0)`
- `ck_audit_entity` — `CHECK (LENGTH(TRIM(entity_type)) > 0)`
- `ck_audit_json` — `CHECK (changes IS JSON)`
- `ck_audit_request` — `CHECK (request_id IS NULL OR LENGTH(TRIM(request_id)) > 0)`
- `ck_audit_ip` — `CHECK (ip_address IS NULL OR LENGTH(TRIM(ip_address)) > 0)`

**Indexes**

- `ix_audit_business` — `(business_id, created_at DESC)`: tenant audit history and retention purge.
- `ix_audit_entity` — `(business_id, entity_type, entity_id, created_at DESC)`: history of one entity.
- `ix_audit_actor` — `(actor_user_id, business_id, created_at DESC)`: actions by one member inside a tenant and FK lookup when a user account is deleted (`actor_user_id` must lead to support the `ON DELETE SET NULL` check).

**Service rules.** Append-only for the application: no update/delete endpoint. `business_id` and
`actor_user_id` come from the authorized request context, never the request body. Writes happen in the
same transaction as the audited mutation where practical; if the mutation rolls back, its audit row rolls
back too. Never store passwords, tokens, invite hashes, file contents or full request bodies. A user who
is later removed from the business keeps `actor_user_id` for history. Controlled tenant purge removes
rows with the business; retention is **PENDING DECISION DB-02**.

---

## 20. View `v_product_stock_status`

**Purpose.** Single source for derived stock status and stock value; not a table and owns no data.
Products are never classified using a stored status column.

```sql
CREATE OR REPLACE VIEW v_product_stock_status AS
SELECT p.id                         AS product_id,
       p.business_id                AS business_id,
       p.category_id                AS category_id,
       p.name                       AS name,
       p.sku                        AS sku,
       p.is_active                  AS is_active,
       p.current_stock              AS current_stock,
       p.low_stock_threshold        AS low_stock_threshold,
       p.purchase_price             AS purchase_price,
       p.selling_price              AS selling_price,
       CASE
         WHEN p.current_stock <= 0 THEN 'out_of_stock'
         WHEN p.current_stock <= p.low_stock_threshold THEN 'low_stock'
         ELSE 'in_stock'
       END                          AS stock_status,
       p.current_stock * p.purchase_price AS stock_value
FROM products p;
```

- Filters and joins must still include `business_id`; the view is not a tenant boundary by itself.
- `stock_value` uses `purchase_price` (cost basis), rounded only at response serialisation.
- Expected consumers: product list stock-status filter, inventory summary, dashboard, reports and
  low-stock notification checks.

---

## 21. `updated_at` trigger inventory

Each table with an `updated_at` column gets a `BEFORE UPDATE` row-level trigger that sets
`:NEW.updated_at := SYSTIMESTAMP` (except tests may disable it; the application may also set the value
explicitly). Ten triggers are expected; the migration must create them after their tables:

| Table | Trigger | `updated_at` column present |
| --- | --- | --- |
| `users` | `trg_users_updated_at` | Yes |
| `businesses` | `trg_businesses_updated_at` | Yes |
| `business_members` | `trg_bm_updated_at` | Yes |
| `categories` | `trg_categories_updated_at` | Yes |
| `products` | `trg_products_updated_at` | Yes |
| `sales` | `trg_sales_updated_at` | Yes |
| `expense_categories` | `trg_expcat_updated_at` | Yes |
| `expenses` | `trg_expenses_updated_at` | Yes |
| `notification_receipts` | `trg_notifrcpt_updated_at` | Yes |
| `assistant_conversations` | `trg_asstconv_updated_at` | Yes |

Tables without `updated_at` (no trigger): `refresh_tokens`, `password_reset_tokens`,
`document_sequences`, `sale_items`, `stock_movements`, `import_jobs`, `notifications`,
`assistant_messages`, `audit_logs`.

---

## 22. Application-enforced invariants (not single-row CHECK constraints)

These cross-row rules must hold in service transactions; the table constraints above are the backstop
where a single-row or FK expression exists.

| ID | Invariant | Enforcement |
| --- | --- | --- |
| INV-01 | At least one active `owner` per business | Membership-change transaction locks owner rows; `409 LAST_OWNER` |
| INV-02 | `sales.total_amount = SUM(sale_items.line_total)` and each `net_amount` formula | Sale creation transaction; `ck_sales_net_formula` covers header only |
| INV-03 | Every stock change inserts one `stock_movements` row and updates `products.current_stock` atomically | Stock service transaction with `FOR UPDATE`; resulting stock never negative |
| INV-04 | Only `completed` sales deduct stock; refund restores stock once | Sale/refund service with sale-row lock and state checks |
| INV-05 | Opening stock creates an `opening` movement | Product-create transaction |
| INV-06 | Low/out-of-stock notifications are at most one per product per type per business-local day per active recipient | `ux_notif_dedupe` + service date calculation in `businesses.timezone` |
| INV-07 | Invitation acceptance requires unexpired, unused hash and matching email | Invitation service transaction; token hash/expiry columns |
| INV-08 | Assistant conversation is accessible only to its owner in that business | Service scopes by `business_id` and `user_id`; DB FK enforces only membership |
| INV-09 | `audit_logs` are append-only and tenant-scoped | Service; no update/delete endpoint; `business_id` from context |
| INV-10 | Business deletion is a controlled purge, never a raw cascade | Service procedure in dependency order (see `RELATIONSHIP_CONSTRAINTS.md §6`) |

---

## 23. Identifier length check

All table, column, constraint, index, trigger and view names in this specification are at most 30
characters. Oracle 26ai allows longer identifiers, but keeping the 30-character ceiling avoids
truncation surprises in tooling and future migrations. The companion documents use the exact same
names; any DDL produced by Django/RunSQL must not auto-generate longer constraint names (set explicit
names in `Meta.constraints` / `db_table` or rename in the migration).

---

## 24. PENDING DECISION references

This specification intentionally leaves the following unresolved items as documented decisions — do
not invent values for them in code without updating this file:

| Decision | Related objects | Summary |
| --- | --- | --- |
| **DB-01** | Not yet created: `plans`, `subscriptions`, `billing_invoices` | Billing is future scope; add only after product approval |
| **DB-02** | `audit_logs` | Coverage, retention period and admin read surface |
| **API-01** | `business_members` | `BusinessMember.user` shape for invited rows |
| **API-02** | `business_members` invitation columns | Accept/resend/revoke endpoints, TTL, email delivery |
| **API-03** | `business_members.status` | Suspend/reactivate endpoint |
| **API-04** | `products.is_active` | Public deactivate/reactivate API and field exposure |
| **API-05** | `businesses.is_active` | Business deactivate/delete/ownership transfer |
| **API-06** | `password_reset_tokens`, `users.email_verified_at` | Reset completion and email verification endpoints |
| **API-07** | `notifications.dedupe_key` | Low-stock throttle day boundary (business-local day recommended) |


