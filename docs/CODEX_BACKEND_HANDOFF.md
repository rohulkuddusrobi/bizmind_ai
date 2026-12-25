# BizMind AI — Codex Backend Handoff

> Architecture freeze: see `docs/architecture/ARCHITECTURE_DECISIONS.md`. This handoff remains the implementation contract only where it is consistent with that approved baseline and `docs/API_COMPATIBILITY_SPEC.md`.

| | |
| --- | --- |
| **Audience** | Codex (backend implementation engineer) and reviewers |
| **Status** | Implementation contract for the Django REST + Oracle backend. No backend code exists yet |
| **Stack** | Python 3.12 · Django 5.2 LTS · Django REST Framework · python-oracledb · Oracle Database 26ai Free (`FREEPDB1`, schema `BIZMIND_USER`) |
| **Do not change** | Frontend source, schema names/columns/constraints, API field names, tenant rules, or anything listed in §14 without explicit approval |

---

## 0. Read order and source of truth

1. **Schema design reference:** [`database/TABLE_SPECIFICATION.md`](../database/TABLE_SPECIFICATION.md), [`database/FINAL_ERD.md`](../database/FINAL_ERD.md) and root [`DATABASE_DESIGN.md`](../DATABASE_DESIGN.md) describe the approved schema design. **Django models and Django migrations are the sole authority for application schema changes.** Documentation never overrides migration state; a disagreement is a blocking review conflict.
2. **Security and tenant rules:** this document §7–§8 + [`database/TENANT_SECURITY_RULES.md`](../database/TENANT_SECURITY_RULES.md) + [`database/RELATIONSHIP_CONSTRAINTS.md`](../database/RELATIONSHIP_CONSTRAINTS.md).
3. **Indexes and performance:** [`database/INDEXING_STRATEGY.md`](../database/INDEXING_STRATEGY.md).
4. **API contract:** [`API_CONTRACT.md`](../API_CONTRACT.md); frontend TypeScript types in `frontend/src/types/` are the field-level check.
5. **Field mapping and known gaps:** [`docs/API_DATABASE_MAPPING.md`](./API_DATABASE_MAPPING.md).
6. **Oracle provisioning and migration specifics:** [`database/ORACLE_SETUP.md`](../database/ORACLE_SETUP.md).
7. **Change history:** [`docs/DATABASE_CHANGELOG.md`](./DATABASE_CHANGELOG.md).

If any two sources conflict, **stop and raise the conflict** instead of choosing silently. For schema
questions Django models and reviewed migrations are authoritative; reconcile design references before changing schema. For HTTP behaviour preserve the API contract except explicitly approved cookie-auth changes.
Gaps that are known are marked **PENDING DECISION** with IDs (`DB-xx`, `API-xx`) in
[`DATABASE_ARCHITECTURE.md`](../database/DATABASE_ARCHITECTURE.md) §9, [`API_DATABASE_MAPPING.md`](./API_DATABASE_MAPPING.md)
§5 and §15 below. Do not invent a resolution.

---

## 1. Goal and scope

Build the v1 backend that serves the existing Next.js frontend at `/api/v1`:

- M1: Django project, Oracle schema, authentication/sessions, businesses, members/invitations, profile;
- M2: categories, products, stock ledger, inventory, low-stock notifications;
- M3: sales, line-item snapshots, invoice numbering/PDF, refunds, stock deduction, live dashboard;
- M4: expense categories, expenses, summaries;
- M5: CSV/XLSX import pipeline (upload → preview → validate → commit → history);
- M6: reports and PDF/XLSX exports;
- M7: AI assistant conversations/messages with grounded data and provenance;
- M8: audit instrumentation, billing/subscriptions only if DB-01 is approved, admin/observability.

Out of scope for this handoff unless separately approved: frontend UI work, billing provider
integration, public API for other clients, native mobile, multi-region deployment.

### 1.1 Repository expectation

Create the backend in a new `backend/` top-level directory (the repository currently has only `frontend/`,
`design-system/`, root docs and this documentation set). Keep `frontend/` untouched. A reasonable layout:

```text
backend/
  manage.py
  requirements.txt              # exact pins; add lock/freeze file as agreed
  config/                       # settings, urls, wsgi/asgi, custom exception handler/renderer
  apps/
    accounts/                   # users, refresh tokens, password reset tokens, auth endpoints
    businesses/                 # businesses, members/invitations, membership resolution
    catalog/                    # categories, products
    sales/                      # sales, sale items, document sequences
    expenses/                   # expense categories, expenses
    inventory/                  # stock movements, stock view helpers, notifications from stock
    imports/                    # import jobs, parsers, validators
    notifications/              # notifications, receipts
    assistant/                  # conversations, messages, provider adapter
    analytics/                  # dashboard, reports, exports
    audit/                      # audit_logs helper (instrumentation pending DB-02)
    common/                     # base models/fields, permissions, mixins, pagination, errors
  tests/
```

Django app labels are an implementation choice, but **database table names and column names are not**.
Use `Meta.db_table` to pin the names in `TABLE_SPECIFICATION.md`, and do not let Django create a
default `auth_user` table or a `django_migrations` dependency on one (see §4.2).

---

## 2. Approved stack

Use the following **exact pins** as the baseline (latest compatible versions verified on 2026-12-26).
Django 5.2 LTS is chosen deliberately: it is the current LTS line and is explicitly supported by
SimpleJWT 5.5.1 (which does not yet list Django 6.1 in its classifiers). Do not upgrade major lines
silently. Pin transitive dependencies before the first deployment and record any change in the PR/commit.

| Package | Pin | Use |
| --- | --- | --- |
| Python | 3.12.x (3.12.10+ patch) | Runtime; check `python --version` at bootstrap |
| `Django` | `5.2.11` | Approved Phase 1 version |
| `djangorestframework` | `3.16.1` | Approved Phase 1 version |
| `djangorestframework-simplejwt` | `5.5.1` | JWT primitives for short-lived access tokens; **not** its stateless refresh views (see §5) |
| `oracledb` | `3.4.1` | Approved Phase 1 Thin driver |
| `django-cors-headers` | `4.9.0` | CORS for the frontend origin |
| `openpyxl` | `3.1.5` | `.xlsx` import and export |
| `xlrd` | `2.0.2` | legacy `.xls` import (first sheet only) |
| `reportlab` | `5.2.0` | PDF invoices and PDF report exports |
| `pytest` | `9.2.0` | Test runner |
| `pytest-django` | `4.14.0` | Django integration |
| `pytest-cov` | `7.1.0` | Coverage on CI |

Standard library for: CSV parsing (`csv`), time zones (`zoneinfo`), UUIDs (`uuid`), decimal math
(`decimal.Decimal`), JSON, hashing (`hashlib`). Do not add a second framework, ORM, JWT library, PDF
library or spreadsheet library without approval.

Not in the baseline:

- **No `django.contrib.admin`**, no `django.contrib.sessions`, no SimpleJWT `token_blacklist` app. They
  create tables and models outside the approved schema. `django.contrib.auth` and `contenttypes` may be
  installed as framework dependencies of DRF/SimpleJWT (§4.2) but their tables are never exposed.
- **No Celery/Redis requirement in v1.** Token cleanup/file-retention jobs are management commands called
  by the platform scheduler. Login/password-reset throttling may use Django's cache framework (LocMem in
  dev; a shared cache in multi-instance production, an ops decision recorded in backend settings).
- **No billing SDK/provider** until DB-01 is approved.
- **No AI vendor SDK is pre-selected.** Implement a provider adapter behind one interface; selecting the
  provider/model and credentials is a separate product/config decision.

CORS: allow only the configured frontend origin(s), allow `Authorization`, `Content-Type`,
`X-Request-ID`; allow `GET, POST, PATCH, DELETE, OPTIONS`; do not use `*` in production.

---

## 3. Configuration and environment

Read all secrets from environment variables (or the deployment secret manager); never commit `.env` files
or credentials. Expected backend environment variables (names are a contract with deployment; values are
local):

| Variable | Purpose |
| --- | --- |
| `DJANGO_SETTINGS_MODULE` | `config.settings` (split dev/test/prod as needed) |
| `DJANGO_SECRET_KEY` | Django secret key; high entropy, not the JWT signing key unless explicitly documented |
| `DJANGO_DEBUG` | `false` outside local development |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated backend hostnames |
| `BIZMIND_DB_DSN` / `BIZMIND_DB_USER` / `BIZMIND_DB_PASSWORD` | Oracle connection values; see `database/ORACLE_SETUP.md` |
| `BIZMIND_JWT_SIGNING_KEY` | Signing key for access tokens (separate from `DJANGO_SECRET_KEY`; support key rotation if practical) |
| `BIZMIND_ACCESS_TOKEN_MINUTES` | Access lifetime; default `15` (proposed contract value) |
| `BIZMIND_REFRESH_TOKEN_DAYS` | Refresh lifetime; default `30` |
| `BIZMIND_FRONTEND_ORIGINS` | CORS allowed origins |
| `BIZMIND_STORAGE_*` | Private object-storage/local-media settings for imports/logo/avatars; no secrets in code |
| `BIZMIND_AI_*` / `BIZMIND_EMAIL_*` | Provider configuration when those integrations are approved |

Django settings requirements:

- `USE_TZ = True`, `TIME_ZONE = "UTC"` (business-local dates are computed per business in Python).
- `AUTH_USER_MODEL = "accounts.User"` from the first migration.
- DRF defaults: JSON only (plus multipart for import upload), `EXCEPTION_HANDLER` pointing to the custom
  error envelope handler, `DEFAULT_AUTHENTICATION_CLASSES` = custom JWT authentication only,
  `DEFAULT_PERMISSION_CLASSES` = authenticated-by-default (public views opt out explicitly),
  `DEFAULT_RENDERER_CLASSES` = JSON renderer only, no browsable API in production, pagination handled
  explicitly by the shared paginator/helper so every paginated response matches the contract.
- `DATA_UPLOAD_MAX_MEMORY_SIZE`/`FILE_UPLOAD_MAX_MEMORY_SIZE` and webserver limits must allow the 10 MB
  upload cap plus overhead; reject larger with `413` before parsing. Use a temp file/stream instead of
  reading huge files into memory.
- Do not enable `APPEND_SLASH` redirects that turn API contract paths into 301s; API paths match the
  contract exactly with trailing-slash policy applied consistently (recommended: no trailing slash,
  `APPEND_SLASH = False`, URL routes defined without trailing slash).
- `SECURE_*`, `SESSION_COOKIE_*`, `CSRF_*`, HSTS and TLS termination settings for production; the API is
  bearer-token based, so no session/CSRF flow is required for API endpoints.

---

## 4. Database ownership, models and Oracle specifics

### 4.1 Schema authority and design references

**Django models and Django migrations are the sole authority for application schema changes.** The database documents describe the approved design, constraints and Oracle behavior and must be reconciled with reviewed migration state. They do not supersede Django migration state.

- Final schema: **19 application tables + 1 view**, 34 foreign keys, 10 `updated_at` triggers, the index
  set in `INDEXING_STRATEGY.md`. `v_product_stock_status` is a view over `products`, not a table.
- **Create the complete schema in the initial migration set (M1)** even though later milestones use
  some tables earlier than others. This avoids structural drift and lets integration tests seed all
  modules. Billing tables (`plans`, `subscriptions`, `billing_invoices`) are **not** part of v1 (DB-01).
- DDL lives only in reviewed Django migrations. No manual tables/indexes in Oracle, no ad-hoc
  `CREATE TABLE` in application startup, no unmanaged `managed = False` shortcut that bypasses migration
  state. Oracle-specific objects are added through `RunSQL` with reverse SQL inside the migrations (see
  `ORACLE_SETUP.md §6`).

### 4.2 Custom user model and framework tables

- `users` is a custom user table, **not** Django's `auth_user`. Use `AbstractBaseUser` + a custom manager;
  do **not** inherit `PermissionsMixin` (its `is_superuser`, `groups`, `user_permissions` columns/M2M
  tables are not in the schema). No `username`, `first_name`, `last_name`, `is_staff`, `date_joined`.
- Map model fields to the exact columns: `password` → `password_hash` (`VARCHAR2(255)`),
  `last_login` → `last_login_at`, plus `id`, `full_name`, `email`, `phone`, `avatar_url`, `is_active`,
  `email_verified_at`, `created_at`, `updated_at`. `USERNAME_FIELD = "email"`, `REQUIRED_FIELDS = ["full_name"]`.
  The custom manager normalizes email to trimmed lower-case on create; the database unique index
  `ux_users_email` is the final guard.
- Include `django.contrib.contenttypes` and `django.contrib.auth` only as needed by DRF/SimpleJWT
  (framework tables such as `django_migrations`, `django_content_type`, `auth_permission`, `auth_group`
  are expected in the schema but never referenced by BizMind code). Do not install `admin` or
  `sessions`. Do not use `PermissionsMixin`/Django groups for business roles: roles live only in
  `business_members`.

### 4.3 Generated DDL must match the spec exactly

Django's default Oracle field mapping is a starting point, **not** proof of compliance. After
`sqlmigrate`/`migrate`, compare `USER_TABLES`, `USER_TAB_COLUMNS`, `USER_CONSTRAINTS`, `USER_INDEXES`,
`USER_TRIGGERS`, `USER_VIEWS` against the specs. Points that require explicit handling:

| Spec requirement | Guidance |
| --- | --- |
| UUID PKs `VARCHAR2(36)` holding lower-case UUID strings | Django `UUIDField` maps differently by version (for example `VARCHAR2(32)`/`RAW(16)`). Use an explicit `CharField(max_length=36)` or custom field that emits `VARCHAR2(36)`; generate UUID v4 strings in Python. No database sequences/triggers for IDs |
| Money `NUMBER(12,2)`, quantities `NUMBER(12,0)` | `DecimalField(max_digits=12, decimal_places=2)` / `(12, 0)`; verify DDL. Use `Decimal`, never `float` |
| Calendar dates `DATE` at midnight | `DateField`; add `ck_*` checks `col = TRUNC(col)`; never timezone-convert these columns |
| Timestamps `TIMESTAMP WITH TIME ZONE` | Verify Django's generated type; if it emits a `TIMESTAMP` without time zone, create columns explicitly with `TIMESTAMP WITH TIME ZONE` through reviewed SQL/custom field. All 14 audit/event timestamp columns must match the spec |
| Booleans `NUMBER(1)` with `IN (0,1)` | Django `BooleanField` on Oracle normally maps to `NUMBER(1)`; verify each check constraint name. API converts to JSON `true/false` |
| `CLOB` + `CHECK (... IS JSON)` | Django `TextField`/`JSONField` mapping may produce `NCLOB` or auto-named checks. Verify type is `CLOB`; add named `ck_impjob_mapping_json`, `ck_impjob_validation_json`, `ck_audit_json` via `RunSQL` |
| `VARCHAR2(n CHAR)` user text | Verify `CHAR_LENGTH_SEMANTICS = 'CHAR'` for text columns; if the schema/database uses byte semantics, use explicit `VARCHAR2(n CHAR)` DDL or a custom field. Code-point length limits in the API are validated in serializers |
| Named constraints/indexes ≤ 30 characters | Disable/avoid auto-generated names that differ. Every constraint/index/FK/trigger name must match the spec exactly. Do not let Django create duplicate single-column FKs on composite children |
| Composite FKs | Not natively expressible as ordinary `ForeignKey` fields. Declare columns and, where the ORM needs a relation, use `ForeignKey(..., db_constraint=False)` so **no** extra single-column FK is created, then add the exact composite FK with `RunSQL`. Required parent unique keys (`uq_cat_tenant`, `uq_products_tenant`, `uq_sales_tenant`, `uq_expcat_tenant`, `uq_bm_business_user`, `uq_notif_tenant`, `uq_asstconv_tenant`) must exist first |
| Composite primary keys | `document_sequences (business_id, doc_type)` and `notification_receipts (notification_id, business_id, user_id)`. Django 5.2 supports `CompositePrimaryKey`; if relation-field restrictions prevent it, define the PK constraint via reviewed SQL and keep the model state consistent. **Never** add a surrogate `id` |
| Function-based unique indexes | `ux_users_email`, `ux_products_sku`, `ux_categories_name`, `ux_expcat_name`, `ux_bm_default`, `ux_bm_pending_email` via `RunSQL` or an equivalent reviewed migration operation |
| `u_product_stock_status` view | Create with `RunSQL` `CREATE OR REPLACE VIEW v_product_stock_status ...` (exact SQL in `TABLE_SPECIFICATION.md` §20); reverse `DROP VIEW` |
| `updated_at` triggers | Create all 10 named triggers in `RunSQL`; reverse drops them. Use `SYSTIMESTAMP`; trigger fires `BEFORE UPDATE FOR EACH ROW` |
| `businesses` no cascade / controlled delete | Do not add `on_delete=CASCADE` on FKs to `businesses`. Set `on_delete=PROTECT` (or `RESTRICT`/`DO_NOTHING` with DB FK) so accidental deletes fail; use the controlled purge service in `RELATIONSHIP_CONSTRAINTS.md §6` only after API-05 is approved |

### 4.4 Model-level conventions

- Use `Meta.db_table` equal to the exact table names (`users`, `refresh_tokens`, …).
- Centralise explicit constraint/index names in `Meta.constraints` or migrations. Do not create indexes
  with `db_index=True` on columns already covered by the specified composite indexes; follow
  `INDEXING_STRATEGY.md` as the complete index list.
- **No extra tables** beyond the 19 + Django framework tables. In particular no `sessions`,
  `token_blacklist`, `user_profiles`, `report_exports`, `assistant_follow_ups`, or `notification_reads`
  tables; the approved designs cover those needs (`notification_receipts`, ephemeral exports, flattened
  assistant metadata, no follow-up persistence).
- `on_delete` in Django models should mirror the database rules in `RELATIONSHIP_CONSTRAINTS.md`
  (`CASCADE` only where the DB FK cascades; `SET_NULL` for nullable actor columns; `PROTECT`/no cascade
  for tenant-owned parents and NO-ACTION relationships).
- Use `transaction.atomic()` for multi-row operations and `select_for_update()` for row locks. Never rely
  on Django's `auto_now`/`auto_now_add` alone for columns with DB defaults/triggers; ensure created_at is
  set consistently and `updated_at` reflects the DB trigger/app convention.
- JSON columns are Python `dict`/`list` serialized with `json.dumps(..., ensure_ascii=False)`; tests must
  prove `IS JSON` accepts all stored payloads, including unicode. Keep validation JSON within the caps in
  §9.6 (all errors/duplicates, up to 200 valid rows) — do not store unlimited rows.

### 4.5 Naming and enum exactness

All enum values in serializers, services and checks must match the frontend unions and the table specs:
`business_type`, `currency`, `role`, membership `status`, sale `status`, `payment_method`, stock
`movement_type`, `reference_type`, import `entity_type`, `file_type`, `status`, `duplicate_strategy`,
notification `type`, assistant `role`, `language`, `status`, `source`. Do not create extra status values
(such as `processing`, `archived`, `invited_pending`) without an approved schema/contract change. Remember
DB enums are stored lower-case strings; API JSON uses the same lower-case values.

---

## 5. Authentication and session implementation

This section is normative; see also `TENANT_SECURITY_RULES.md §5`.

### 5.1 Password and user rules

- Use Django's password hashing API (`make_password`, `check_password`) with the configured hashers
  (Argon2id preferred if the package/runtime supports it, PBKDF2 fallback). Store only the hash in
  `users.password_hash`. Never return/log it.
- Email is trimmed and lower-cased before storage and lookup. Registration duplicate → `409
  EMAIL_ALREADY_EXISTS` with `details[].field = "email"`; login unknown email and wrong password both →
  `401 INVALID_CREDENTIALS` with the same safe message. Disabled user (`is_active = 0`) → `403
  ACCOUNT_DISABLED` on login after credential verification only if contract permits; never reveal
  account existence for an unknown email.
- `POST /auth/register` creates the user and starts a session (family + first refresh token + access
  token) in one transaction and returns `201 AuthSession`. No business is created automatically.
- Password rules mirror the Zod schema: 8–72 characters with at least one letter and one digit (and any
  other rule in `frontend/src/schemas/auth.ts` / `API_CONTRACT.md §6.1`). `full_name` 2–80 chars trimmed.
- `PATCH /auth/me` updates only `full_name`, `phone`, `avatar_url`; email change is not in v1.
- `POST /auth/change-password`: verify `current_password` (mismatch → `422 INVALID_CURRENT_PASSWORD`),
  validate new password rules (`422 VALIDATION_ERROR`), update hash, and **revoke every other refresh
  token family of the user, keeping the caller's current family** (`family_id = access_token.sid`).
  Return `200 MessageResponse`.
- `POST /auth/forgot-password`: always return the same neutral `200 MessageResponse` whether or not the
  account exists; validate email format only. If the user exists, create a single-use reset token row
  with only its SHA-256 hash stored. Email delivery and completion endpoints are **PENDING DECISION
  API-06/API-02**; do not add undocumented confirm/reset endpoints or leak token existence.

### 5.2 Access token

- JWT signed with `BIZMIND_JWT_SIGNING_KEY` (HS256 baseline; if switching to RS256/EdDSA, update config
  and docs first). Lifetime from `BIZMIND_ACCESS_TOKEN_MINUTES` (default 15 min = 900 seconds).
- Required claims: `sub` (user UUID string), `iat`, `exp`, `jti` (unique UUID), `type` = `"access"`, and
  the internal `sid` (`refresh_tokens.family_id` UUID string). No tenant id, role, email or permission
  claims. `API_CONTRACT.md §2` claims list is the contract; `sid` is the documented internal addition
  (`DATABASE_ARCHITECTURE.md §5.1`).
- **Do not use SimpleJWT's default `token_type` claim if it differs from `type`.** Verify token claims in
  tests. Using a customised SimpleJWT token class or PyJWT directly is fine; do not add refresh tokens as
  JWTs.
- Validate signature, expiry and claim types on every protected request. Missing/invalid → `401
  UNAUTHENTICATED`; expired → `401 TOKEN_EXPIRED`; disabled or missing user → `403 ACCOUNT_DISABLED` or
  `401 UNAUTHENTICATED` as appropriate (never authenticate a disabled user). `access_token` is never
  stored in the database.
- `AuthTokens` response: `{access_token, refresh_token, token_type: "Bearer", expires_in}`.

### 5.3 Refresh tokens and rotation families

Refresh tokens are **opaque random strings** (for example 32 bytes from `secrets.token_urlsafe(32)` or
`secrets.token_hex(32)`); only `SHA-256 hex` is stored in `refresh_tokens.token_hash`. Return the raw
token only once in the response. Never log it.

On login/register (new session):

1. Create root token row: `id = uuid4()`, `family_id = id`, `user_id`, `token_hash = sha256(raw)`,
   `generation = 1`, `expires_at = now + 30 days`, `parent_token_id = NULL`.
2. Issue access token with `sid = family_id`.
3. Commit, then return tokens.

On `POST /auth/refresh`:

1. Validate `refresh_token` present (missing → `422`), compute hash.
2. In a transaction, lock the row by `token_hash` (`SELECT ... FOR UPDATE`).
3. If no row, expired, `revoked_at` set, or `used_at` set:
   - If a row exists with `used_at`/`revoked_at` (reuse), revoke **all non-revoked rows in that
     `family_id`** with `revoked_reason = 'reuse'` and `revoked_at = SYSTIMESTAMP`.
   - **Commit that revocation before returning `401 INVALID_TOKEN`.** Raising an exception inside the
     same `atomic()` block would roll the revocation back. Implement this carefully (e.g. perform the
     revocation in an inner atomic block that catches and commits, then raise the API error outside it).
   - Unknown hash/expiry without an existing row simply returns `401 INVALID_TOKEN`.
4. If valid: mark current row `used_at = now`, `revoked_at = now`, `revoked_reason = 'rotated'`; insert a
   new row with a new `id` and raw token, same `family_id`, `parent_token_id = old.id`,
   `generation = old.generation + 1`, new `expires_at = now + 30 days`; issue a new access token with the
   same `sid`; commit and return `200 AuthTokens`.

Concurrency note: two concurrent refreshes with the same token serialize on the row lock; the second sees
`used_at` and follows the reuse path, revoking the newly issued token as well. That is the required
strict reuse policy from the contract; document it for frontend retry logic and write a concurrency test.

On `POST /auth/logout`:

- Requires a valid access token (Bearer). Revoke all non-revoked rows in `family_id = sid` with
  `revoked_reason = 'logout'` and `revoked_at = now`. Return `200 MessageResponse` (for example
  `{"message": "Signed out."}`). **Idempotent:** an already-revoked/rotated family still returns `200`.
- Do not revoke other sessions/families of the user; logout is per current session.

On password change: revoke all non-revoked rows for `user_id = current_user.id` where
`family_id <> current_sid` (reason `password_change`). Keep the current family usable as required by
"all other refresh tokens".

Token cleanup: a management command deletes expired or revoked token rows after a safe grace period
(long enough that reuse detection is not weakened before expiry; for example after `expires_at` has
passed). `parent_token_id ON DELETE SET NULL` handles self-reference cleanup. Do not schedule cleanup
inside request paths.

SimpleJWT warning: **do not use** `TokenRefreshView`, `TokenObtainPairView`, or SimpleJWT's
`RefreshToken` for this flow. They are stateless, do not implement our SHA-256 opaque token table,
rotation family, reuse detection, logout by `sid`, or password-change revoke-other. Use JWT primitives
only where helpful (signing/verification/claim handling).

### 5.4 Rate limiting

- Login: enforce the proposed 5 failed attempts per email + IP per 15 minutes → `429 RATE_LIMITED` with
  `Retry-After`. Count failures, not successes; clear/reset on successful login as appropriate. Use
  Django cache/DRF throttle configuration; in multi-instance production a shared cache is required (ops
  decision, not a schema change).
- Forgot-password: throttle per email + IP to reduce abuse; always return the neutral response when not
  throttled.
- Refresh/logout: optional generous throttle; avoid breaking normal rotation loops.

---

## 6. HTTP contract conformance

The frontend (`frontend/src/services/api/http-client.ts`) already implements the envelope and unwraps
`data`. The backend must match it byte-for-byte.

| Area | Rule |
| --- | --- |
| Base path | All routes live under `/api/v1/...`, with **no trailing slash** (`APPEND_SLASH = False`; do not let Django answer `301` redirects). |
| Success envelope | `{"success": true, "data": <payload>}`. Paginated lists add `"meta": {"pagination": {"page", "page_size", "total_items", "total_pages"}}`. Non-paginated lists (`BusinessMembership[]`, `Category[]`, `BusinessMember[]`, `ExpenseCategory[]`) have no pagination meta. |
| Error envelope | `{"success": false, "error": {"code", "message", "details": [{"field"?, "code"?, "message"}]}, "meta": {"request_id": "..."}}`. `message` is user-safe; `details[].field` uses dot/bracket paths (`items.0.quantity`, `mapping.selling_price`) so the UI maps them onto form fields. |
| Request id | Middleware generates/accepts `X-Request-ID`, stores it as `request.request_id`, echoes it in `meta.request_id` on success and error, and passes it to `audit_logs.request_id`. |
| Cache headers | `Cache-Control: no-store` on API responses. |
| Status codes | `201` for `POST /auth/register`, `POST /businesses`, `POST /members`, `POST /categories`, `POST /products`, `POST /sales`, `POST /expenses`, `POST /expense-categories`, `POST /inventory/movements`, `POST /imports`, `POST /assistant/messages`; `204` for DELETE endpoints; `200` for all other GET/PATCH/POST (including `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/change-password`, `POST /sales/{id}/refund` → `Sale`, `POST /notifications/...`, `POST /imports/{id}/validate`, `POST /imports/{id}/commit`, `GET .../invoice`, `GET .../export`); `400` malformed JSON/query (`page < 1`); `401` auth; `403` role/ACCOUNT_DISABLED; `404` not visible; `409` state/conflict; `413` upload over 10 MB; `422` validation; `429` throttled; `503` AI provider unavailable. |
| Pagination | `page` 1-based default `1`; `< 1` → `400`. `page_size` default `20`, minimum `1`, maximum `100`. **Decision for implementation:** values above 100 are clamped to `100` and the response `meta.pagination.page_size` reports `100` (contract permits clamp or `422`; clamping is recommended). `values < 1` → `422`. A page past the last returns `200` with `data: []` and accurate metadata; `total_pages = 0` when `total_items = 0`. Offset implementation: `OFFSET (page-1)*page_size FETCH NEXT page_size ROWS ONLY` plus a same-predicate `COUNT`. |
| Sorting | `sort=field` ascending, `sort=-field` descending. Defaults and allowed values per endpoint exactly as in `API_CONTRACT.md`. Anything else → `422 VALIDATION_ERROR` with `details[].field = "sort"`. Never interpolate client text into `ORDER BY`; map allow-listed values to fixed column expressions. |
| Search | `search` case-insensitive contains (`%term%`), trimmed; blank is ignored. Unknown query parameters are ignored. |
| Dates | API calendar dates are `YYYY-MM-DD` strings ↔ Oracle `DATE` at midnight (`TRUNC`). Never run them through a timezone. Range params are inclusive; `date_from > date_to` → `422`; report/dashboard spans > 366 days → `422`. |
| Timestamps | API timestamps are ISO-8601 UTC with a `Z` suffix (e.g. `2026-12-26T09:15:00Z`); database columns are `TIMESTAMP WITH TIME ZONE`. Serialise with UTC and `Z` (e.g. `dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")` or isoformat with `Z`), handling Oracle `tzinfo` returns. |
| Money | Serialise as fixed 2-decimal strings (`"1250.50"`) from `Decimal` values; never use `float` in Python. Round only at presentation boundaries (`ROUND_HALF_UP`, 2 dp); keep full precision in computations and quantise the final value. |
| Booleans | JSON `true`/`false`; DB `NUMBER(1)` 0/1. Convert explicitly. |
| Enums | Lower-case strings exactly matching the TypeScript unions and `ck_*` constraints. No extra values. |
| Counts | `product_count`, `expense_count`, `items_count`, `updated_count` etc. are integers, never strings. |
| No extra keys | Report documents, DashboardOverview, and every typed object must contain the documented keys and nothing that contradicts the TS interfaces. Additive optional changes require the contract change process (`API_CONTRACT.md §12`). |

**Error code reference for implementation** (from `API_CONTRACT.md §3.5`): `VALIDATION_ERROR` 422,
`BAD_REQUEST` 400, `UNAUTHENTICATED` 401, `TOKEN_EXPIRED` 401, `INVALID_TOKEN` 401,
`INVALID_CREDENTIALS` 401, `ACCOUNT_DISABLED` 403, `INVALID_CURRENT_PASSWORD` 422, `FORBIDDEN` 403,
`NOT_FOUND` 404, `CONFLICT` 409, `EMAIL_ALREADY_EXISTS` 409, `ALREADY_MEMBER` 409, `DUPLICATE_NAME`
409, `DUPLICATE_SKU` 409, `CATEGORY_IN_USE` 409, `PRODUCT_IN_USE` 409, `LAST_OWNER` 409,
`INVALID_STATE` 409, `INSUFFICIENT_STOCK` 409, `IMPORT_FILE_INVALID` 422, `RATE_LIMITED` 429,
`AI_PROVIDER_UNAVAILABLE` 503. Success messages use `MessageResponse { "message": "..." }`.

---

## 7. Authorization, tenancy and ownership enforcement

This section restates the non-negotiable runtime rules; the full model is in
[`database/TENANT_SECURITY_RULES.md`](../database/TENANT_SECURITY_RULES.md).

### 7.1 The mandatory resolution order

For **every** tenant endpoint (`/businesses/{business_id}/...`):

1. **Authenticate** the Bearer JWT (signature, expiry, `type == "access"`, required claims). Missing or
   invalid → `401 UNAUTHENTICATED`; expired → `401 TOKEN_EXPIRED`. Load `users` by `sub`; require
   `is_active = 1` or fail authentication (never authenticate a disabled account). Do not trust a
   client-supplied user id.
2. **Resolve the tenant context** with one query:
   `business_members WHERE business_id = :path_business_id AND user_id = :token_sub AND status = 'active'`
   joined to `businesses WHERE id = :path_business_id AND is_active = 1`.
   If the business does not exist, is inactive, the caller has no membership, or the membership is
   `invited`/`suspended` → **`404 NOT_FOUND`**.
3. **Check the capability** from the role table. A member whose role lacks the capability →
   **`403 FORBIDDEN`**.
4. **Scope object queries** with `business_id = :resolved_business_id` in addition to the object id.
   A missing object or an object from another tenant → `404 NOT_FOUND`.
5. **Enforce record-level ownership** where the database cannot (assistant conversations, notifications
   and receipts, own profile only).
6. **Apply write rules** from server context only.

Step 2 always precedes step 3: a non-member probing any tenant id receives `404` regardless of what
the route requires, so permissions never confirm the existence of a tenant to an outsider.

### 7.2 Business id and actor values never come from the request body

- `business_id` is taken from the URL and validated through membership; a `business_id` in a JSON body
  is never read and must not influence any query. Request serializers do not declare `business_id`.
- `created_by`, `user_id` (membership, conversation, notification), `invited_by`, `actor_user_id`,
  `request_id` are server-controlled. Reject or ignore client attempts; never mass-assign.
- `id` values are generated server-side with `uuid.uuid4()` (never accepted from the client on create).
- `current_stock` is accepted only on product **create**; on PATCH it is rejected (`422`). Stock changes
  happen only through the stock service.
- The capability matrix (identical to the frontend `Permission` union, enforced server-side):

| Capability | Owner | Manager | Staff | Viewer |
| --- | :-: | :-: | :-: | :-: |
| `dashboard:view` | ✅ | ✅ | ✅ | ✅ |
| `products:view`, `sales:view`, `inventory:view` | ✅ | ✅ | ✅ | ✅ |
| `products:manage` | ✅ | ✅ | — | — |
| `categories:manage` | ✅ | ✅ | — | — |
| `sales:manage` | ✅ | ✅ | ✅ | — |
| `expenses:view`, `analytics:view` | ✅ | ✅ | — | ✅ |
| `expenses:manage` | ✅ | ✅ | — | — |
| `inventory:manage` | ✅ | ✅ | ✅ | — |
| `imports:manage` | ✅ | ✅ | — | — |
| `assistant:use`, `notifications:view` | ✅ | ✅ | ✅ | ✅ |
| `settings:view`, `settings:manage`, `members:manage` | ✅ | — | — | — |

`GET /businesses/{id}` requires any active member (no separate capability). `GET /members` requires
`settings:view`; all member mutations require `members:manage` (Owner only).

### 7.3 Record-level ownership rules

| Data | Rule |
| --- | --- |
| Assistant conversations and messages | Always filter `business_id = :b AND user_id = :caller`. Another member of the same business gets `404`, not `403`. Messages are only reachable through their conversation. |
| Notifications | Visible to the caller only if `business_id = :b AND (user_id = :caller OR user_id IS NULL)`. A notification id belonging to another recipient in the same business → `404`. |
| Notification receipts | Always keyed `(notification_id, business_id, user_id = caller)`; never create a receipt for a notification not visible to the caller. |
| Profile / password | Only the authenticated user's own `users` row via `/auth/me` and `/auth/change-password`. |
| Members | Target lookup `WHERE id = :member_id AND business_id = :b`. An owner row is never editable/removable through the members API (`409 INVALID_STATE`), and the last active owner is protected (`409 LAST_OWNER`) under `SELECT ... FOR UPDATE` on active owner rows. |
| Business settings | `PATCH /businesses/{id}` is Owner-only (`settings:manage`). It can never change `is_active`, ownership, or id. |

### 7.4 Database-level guarantees and limits

- Composite tenant FKs (e.g. `fk_sitem_sale`, `fk_sitem_product`, `fk_products_category`,
  `fk_expenses_category`, `fk_stkmov_product`, `fk_notifrcpt_notification`, `fk_notifrcpt_member`,
  `fk_asstmsg_conv`, `fk_notif_member`, `fk_asstconv_member`) make cross-tenant references
  unrepresentable in stored data. They do **not** replace the `business_id` predicate in queries; the
  database does not know the caller's tenant. See `RELATIONSHIP_CONSTRAINTS.md §3.3`.
- There is **no `ON DELETE CASCADE` from `businesses`**. Django FKs to `businesses` use
  `on_delete=PROTECT`/`db_constraint=True` matching the DB `NO ACTION`. Tenant deletion, if approved
  (**API-05**), runs the controlled purge order in `RELATIONSHIP_CONSTRAINTS.md §6`.
- `businesses.is_active = 0` is internal and has no endpoint yet (**API-05**). Tenant resolution must
  treat an inactive business as not found (`404`). No v1 endpoint sets it to 0.
- `products.is_active = 0` is internal and has no endpoint yet (**API-04**). Every product created in
  v1 has `is_active = 1`. Active lists, stock views and new sales filter `is_active = 1`; all products
  are active until API-04 is decided.
- Composite FKs cannot express "notification recipient user must still be an active member" or
  "conversation owner is caller"; those stay service-enforced. Required cross-tenant tests are in
  `TENANT_SECURITY_RULES.md §9`.

---

## 8. Module build sequence

Build in milestone order, creating the **complete 19-table schema + view + triggers in the first
migration set** (M1). Each milestone ends only when its endpoints, transaction rules and tests are
green and `sqlmigrate` output has been checked against the specs.

### 8.1 M1 — Accounts, tenancy, memberships (tables: `users`, `refresh_tokens`, `password_reset_tokens`, `businesses`, `business_members`)

**Auth endpoints (`/auth/...`)** — exact behaviour is in §5 and `API_CONTRACT.md §6`:

| Endpoint | Contract notes |
| --- | --- |
| `POST /auth/register` | Validate `full_name` 2–80 trimmed, `email` valid ≤ 254 stored lower-case, password 8–72 with ≥ 1 letter and ≥ 1 digit. Duplicate email (case-insensitive) → `409 EMAIL_ALREADY_EXISTS` with `details[0].field = "email"`. In one transaction create user + root refresh token family; return `201 AuthSession` (`user` + `tokens`). No business created. |
| `POST /auth/login` | Same `401 INVALID_CREDENTIALS` message for unknown email and wrong password (do constant-work hashing where practical). Disabled account with correct credentials → `403 ACCOUNT_DISABLED`; inactive account must never authenticate. On success create a **new** refresh family + access token; update `last_login_at`; return `200 AuthSession`. Rate limit failures per email + IP (proposed 5 / 15 min → `429 RATE_LIMITED`, `Retry-After`). |
| `POST /auth/refresh` | Opaque refresh token in body; rotate in family per §5.3/§5.4. Missing field → `422`; invalid/expired/revoked/reused → `401 INVALID_TOKEN` after persisting family revocation on reuse. Return `200 AuthTokens`. |
| `POST /auth/logout` | Bearer required; revoke current family named by access-token `sid`; idempotent `200 MessageResponse`. |
| `POST /auth/forgot-password` | Neutral `200 MessageResponse` always. Create a `password_reset_tokens` row with SHA-256 of a random single-use token, short expiry (proposed 1 hour), invalidating prior unused rows for the user. Email delivery and completion endpoints are **PENDING DECISION API-06** — do not add undocumented routes. |
| `POST /auth/change-password` | Verify `current_password` → `422 INVALID_CURRENT_PASSWORD`; validate new password → `422 VALIDATION_ERROR`; update hash; revoke all refresh rows for the user where `family_id <> current sid` with reason `password_change`; `200 MessageResponse`. |
| `GET /auth/me` | `200 User` from the `users` row (`id, full_name, email, phone, avatar_url, created_at`). |
| `PATCH /auth/me` | Partial update of `full_name`, `phone`, `avatar_url` only; `200 User`. Email cannot change. |

**Business endpoints (`API_CONTRACT.md §7`)**:

- `GET /me/businesses` — filter `business_members.user_id = caller AND status = 'active'` (and the
  business active), join `businesses`, order `is_default DESC, created_at ASC`, return
  `BusinessMembership[]` with embedded `BusinessSummary`. Never include invited/suspended rows.
- `POST /businesses` — validate `name` 2–120 trimmed, `business_type` enum, optional `currency`
  (default `BDT`), `phone`, `address`, `invoice_prefix` (1–12, upper-cased; derive from name when
  omitted — deterministic slug of letters/digits). Server sets `timezone = 'Asia/Dhaka'`,
  `low_stock_threshold_default = 5`, `logo_url = NULL`, `is_active = 1`, `created_by = caller`,
  `id = uuid4()`. In one transaction insert the business and the caller's active `owner` membership
  (`is_default = 1` iff the user has no other active membership). Return `201 Business`
  (`Business` has no `is_active` field).
- `GET /businesses/{business_id}` — any active member; `200 Business`.
- `PATCH /businesses/{business_id}` — Owner only; partial update of `BusinessUpdatePayload` fields.
  Validate IANA timezone with `zoneinfo.ZoneInfo`; `invoice_prefix` upper-cased 1–12; thresholds
  integer ≥ 0; `logo_url` an allowed https URL or null; enum checks; text length limits. Changing
  `currency` or `invoice_prefix` never rewrites existing sales. `200 Business`.
- Members list — Owner only (`settings:view`); returns **all** statuses as `BusinessMember[]`, not
  paginated; `search` matches active member `users.full_name`/`users.email` or `invited_email` for
  invited rows; `status` filters; order is not specified in the contract (see mapping doc note).
- `POST /members` — Owner only. Body `{email, role}` with `role ∈ manager|staff|viewer`; `owner`
  → `422`. Normalize email lower-case.
  - If the email belongs to an existing user: if that user already has any `business_members` row in
    this business → `409 ALREADY_MEMBER`; otherwise insert an **active** row
    (`status='active'`, `user_id`, `accepted_at = now`, `invited_by = caller`, no invite fields) and
    return `201 BusinessMember`.
  - If no user exists (or the invite is for a non-user): check pending invite
    (`status='invited'`, same lower-case `invited_email`) → `409 EMAIL_ALREADY_EXISTS`. Otherwise
    insert an **invited** row (`user_id NULL`, `invited_email`, `invite_token_hash` = SHA-256 of a
    random token, `invite_expires_at` = now + TTL (proposed 7 days), `invited_by`, `is_default=0`) and
    return `201 BusinessMember`. **The response shape for this case is blocked by PENDING DECISION
    API-01** (`BusinessMember.user` is non-null `UserSummary` with an `id`, but no user exists yet).
    Do not invent a placeholder user row or fake UUID. Implement the storage path and unit-test it;
    wire the response only once API-01 is decided.
  - Invitations are **never** `owner`, and raw invite tokens must not be logged or stored.
- `PATCH /members/{member_id}` — Owner only; body `{role}` excludes `owner` (`422` otherwise). Target
  scoped to `business_id`. Target `role = 'owner'` → `409 INVALID_STATE`. In the transaction lock the
  business's active owner rows; protect the last active owner (`409 LAST_OWNER`, though changing a
  non-owner to a non-owner role normally cannot trigger it). `200 BusinessMember`.
- `DELETE /members/{member_id}` — Owner only; scoped. Target owner row → `409 INVALID_STATE` per
  contract; last active owner guard → `409 LAST_OWNER`; removing an ownerless last-owner case must
  also be impossible. Deleting an `invited` row revokes the invitation. Removing an active/suspended
  row deletes the membership; the DB cascades the user's notifications, receipts and assistant
  conversations for that business. `204`. (Receipt rows are keyed to the member.)
- **Invitation acceptance, resend, revoke-expired and TTL/email delivery are PENDING DECISION API-02**
  — there are no endpoints in v1. Keep the invitation service methods isolated so they can be wired
  when approved. **Status changes to `suspended` are PENDING DECISION API-03** (no endpoint).

### 8.2 M2 — Catalogue, products, inventory (tables: `categories`, `products`, `stock_movements`, `notifications`, `notification_receipts`)

**Categories** (`API_CONTRACT.md §9.1`):
- `GET /categories` (`products:view`) — all categories of the business ordered by `name`; each
  includes read-only `product_count` (count of products in that business/category, active and
  inactive).
- `POST /categories` (`categories:manage`) — `name` trimmed 1–80, `description` ≤ 400 or null.
  Duplicate case-insensitive name (`LOWER(name)` within business) → `409 DUPLICATE_NAME` with
  `details[].field = "name"`. Insert with `id`, `business_id` from context; `201 Category`.
- `PATCH /categories/{id}` — partial `name`/`description`; duplicate guard excludes self; `200`.
- `DELETE /categories/{id}` — one transaction: `UPDATE products SET category_id = NULL WHERE
  business_id = :b AND category_id = :c`, then delete the category scoped to business; `204`. No
  composite `ON DELETE SET NULL`.

**Products** (`API_CONTRACT.md §9.2`):
- `GET /products` (`products:view`) — always filter `business_id = :b AND is_active = 1`; filters
  `search` (name or SKU contains), `category_id` (UUID; literal `uncategorized` → `IS NULL`),
  `stock_status` (derived: `out_of_stock` `current_stock <= 0`; `low_stock` `current_stock > 0 AND
  current_stock <= low_stock_threshold`; `in_stock` `current_stock > low_stock_threshold`); sorts map
  to `ix_products_*` indexes; default `-created_at`. Include `category` summary only when
  `include=category` is passed on the list (always included on single GET). `Product` exposes no
  `is_active` field.
- `POST /products` (`products:manage`) — validate all fields (`name` 1–160, `sku` 1–64, unique per
  business ignoring case → `409 DUPLICATE_SKU` with field `sku`, `category_id` scoped to the same
  business or null → `404`/validation as contract states, prices decimal ≥ 0, `current_stock`
  integer ≥ 0, `low_stock_threshold` integer ≥ 0, `description` ≤ 1000 or null). Server sets `id`,
  `business_id`, `is_active = 1`, `created_by = caller`, timestamps. If `current_stock > 0`, insert
  one `opening` movement in the same transaction: `quantity = current_stock`, `unit_cost =
  purchase_price` (or null), `reference_type = NULL`, `reference_id = NULL`, `note = 'Opening
  stock'`, `occurred_at = now`, `created_by = caller`. Return `201 Product` (with category if the
  contract shape includes it on create; follow the serializer used by single GET).
- `GET /products/{id}` (`products:view`) — scoped; active only; includes `category`. `404` otherwise.
- `PATCH /products/{id}` — partial; **reject `current_stock` with `422`** if present; re-check SKU
  uniqueness excluding self; category scoped; `200 Product`.
- `DELETE /products/{id}` — scoped; if any `sale_items` row exists for `(business_id, product_id)`
  → `409 PRODUCT_IN_USE` with field-level detail; otherwise delete the product row (the DB cascades
  its `stock_movements`). `204`.

**Inventory** (`API_CONTRACT.md §9.5`) — all reads use `inventory:view`, manual movement uses
`inventory:manage`:
- `GET /inventory/summary` — only active products (`is_active = 1`): counts `in_stock`, `low_stock`,
  `out_of_stock`, `total_products`; `stock_value = SUM(current_stock * purchase_price)` formatted
  2 dp; `low_stock_products` = active `low_stock`/`out_of_stock` products ordered out-of-stock first,
  then lowest stock, capped at 50, as `LowStockAlert[]`.
- `GET /inventory/stock` — paged `StockLevelRow[]` over active products joined to category name
  (`category_name`), filters `search`, `status`, `category_id`, sorts `name` (default), `-name`,
  `current_stock`, `-current_stock`, `-stock_value`; `status`/`stock_value` derived from
  `v_product_stock_status` semantics (`current_stock * purchase_price`); format `stock_value` as a
  money string.
- `GET /inventory/movements` — paged over `stock_movements` scoped to business; filters `product_id`,
  `movement_type`, `date_from`/`date_to` applied to `occurred_at` in the business timezone (convert
  to UTC half-open `[from 00:00, to+1 00:00)`); sorts `-occurred_at` default / `occurred_at`; embed
  `product {id, name, sku}` (and `created_by` from the row). Includes every system and manual movement.
- `POST /inventory/movements` (`inventory:manage`) — body `StockMovementCreatePayload`:
  - `movement_type` ∈ `in | out | adjustment`; `sale | return | opening` → `422`.
  - `quantity`: integer ≥ 1 for `in`/`out`; signed non-zero integer for `adjustment`.
  - `note`: optional ≤ 400 for `in`/`out`; **required** non-blank for `adjustment`.
  - `unit_cost`: optional decimal ≥ 0; `occurred_at`: optional UTC timestamp, default now, not in the
    future.
  - Transaction: lock the product row `WHERE id = :product_id AND business_id = :b AND is_active = 1
    FOR UPDATE` (not found → `404`; inactive → `404` until API-04). Compute delta: `in` `+qty`, `out`
    `-qty`, `adjustment` signed `qty`. If resulting stock `< 0` → `409 INSUFFICIENT_STOCK` with
    `details[].field = "quantity"`. Insert the movement with `reference_type = 'manual'`,
    `reference_id = NULL`, `created_by = caller`, `occurred_at` as supplied/now. Update
    `products.current_stock` in the same transaction. Create low/out-of-stock notifications per §8.6.
    Return `201 StockMovement` with embedded `product`.
  - The same stock-mutation service is reused by sale creation, refund and import commit:
    **never update `current_stock` anywhere else.**

### 8.3 M3 — Sales and invoices (tables: `sales`, `sale_items`, `document_sequences`, `stock_movements`)

**`POST /sales` (`sales:manage`)** — single transaction:
1. Validate payload: `items` at least 1; each `quantity` integer ≥ 1; optional `unit_price` decimal
   ≥ 0; `discount` decimal ≥ 0 and ≤ sum of line totals (default `0.00`); `payment_method` enum;
   `status` ∈ `completed | pending` (default `completed`); `customer_name` / `notes` length limits
   (use the frontend schema/spec lengths: customer_name ≤ 160, notes ≤ 1000); `sale_date` defaults to
   **today in `businesses.timezone`** and may not be later than that today (backdating allowed).
2. Load every referenced product with `WHERE id IN (...) AND business_id = :b AND is_active = 1`.
   Any missing / foreign / inactive product → `404 NOT_FOUND`. Lock product rows only for
   `completed` sales, ordered by `product_id` to avoid deadlocks.
3. Snapshot `product_name`, `sku`, `unit_cost = products.purchase_price`; default `unit_price =
   products.selling_price` when omitted. Compute `line_total = quantity * unit_price` (Decimal),
   `total_amount = SUM(line_total)`, `net_amount = total_amount - discount`.
4. For `completed`, aggregate quantity per product across lines and verify
   `current_stock >= required`; otherwise roll back and return `409 INSUFFICIENT_STOCK` with the
   offending `items[i].quantity` in `details`.
5. Allocate the invoice number inside the transaction: ensure a
   `document_sequences (business_id, 'sale_invoice')` row exists (handle concurrent insert safely),
   then `SELECT last_number ... FOR UPDATE`, increment, format
   `{invoice_prefix}-{YYYYMM}-{LPAD(seq, 4, '0')}` where `YYYYMM` comes from the business-local
   `sale_date`. `uq_sales_invoice` is the final uniqueness guard; on a lost race, retry the
   transaction once or surface a conflict — never return a duplicate. Counter is per business and
   monotonic across months.
6. Insert `sales` (id uuid4, `business_id`, `created_by = caller`, timestamps) and `sale_items`
   (each with id uuid4; same product may appear on multiple lines).
7. For `completed`: insert one `sale` movement per product (positive `quantity`, `reference_type =
   'sale'`, `reference_id = sale.id`, `note` optional) and decrement `current_stock` by the sold
   quantity; assert it never goes negative. For `pending`: **no stock movement, no stock change**.
8. Evaluate low/out-of-stock notifications for affected products (§8.6) and insert them within the
   transaction.
9. Return `201 Sale` including `sale_items`.

**`GET /sales` (`sales:view`)** — paged `SaleSummary[]` scoped to business; filters on `sale_date`
inclusive `date_from`/`date_to`, `status`, `payment_method`, `search` over `invoice_number` or
`customer_name`; sort `-sale_date` default, `sale_date`, `-net_amount`, `net_amount`;
`items_count` computed via `sale_items` count (avoid N+1 for pages: a grouped subquery/join over the
page's sale ids). **`GET /sales/{sale_id}`** — scoped; `200 Sale` with `sale_items` ordered
deterministically (`id`), `404` otherwise.

**`POST /sales/{sale_id}/refund` (`sales:manage`)** — transaction: lock sale by `id AND
business_id FOR UPDATE`; require `status = 'completed'` else `409 INVALID_STATE` (covers double
refund); load its sale items and lock the referenced products ordered by `id`; for each item insert a
`return` movement (positive `quantity`, `reference_type = 'return'`, `reference_id = sale.id`) and
increment `products.current_stock` by the quantity; set `sales.status = 'refunded'`; commit; return
`200 Sale` with items. Refund restores stock once and never deletes or edits sale items.

**`GET /sales/{sale_id}/invoice` (`sales:view`)** — scoped sale; render a PDF invoice **on demand**
(business name/address/phone, invoice number, sale date, customer, line snapshots, totals, payment
method, status, currency). Return `200 { invoice_url, invoice_number }` where `invoice_url` is a
short-lived signed URL (proposed 15 minutes) to a download endpoint that re-validates signature + expiry
and renders/streams the PDF. No PDF file or invoice table is persisted in the database.

### 8.4 M4 — Expenses (tables: `expense_categories`, `expenses`)

- `GET /expense-categories` (`expenses:view`) — list ordered by name with `expense_count`; not
  paginated. Writes require `expenses:manage`. Duplicate lower-case name → `409 DUPLICATE_NAME`.
  Delete: if any `expenses` row references the category inside the business → `409 CATEGORY_IN_USE`;
  otherwise delete. `expenses.category_id` is non-null and blocks deletion at the DB
  (`fk_expenses_category`).
- `GET /expenses` (`expenses:view`) — paged `Expense[]`; filters `date_from`/`date_to` on
  `expense_date`, `category_id`, `payment_method`, `search` (description or reference); sorts
  `-expense_date` default, `expense_date`, `-amount`, `amount`. Each row includes its `category`
  summary (`id`, `name`).
- `POST /expenses` — validate `category_id` is in this business (foreign/missing → `404`/`422` per
  contract), `description` 1–300, `amount` decimal > 0, `expense_date` valid and not in the future
  (business timezone), `payment_method` enum, `reference` ≤ 100 or null. `201 Expense`.
- `GET /expenses/{id}`, `PATCH /expenses/{id}` (partial, same validation + tenant-scoped category),
  `DELETE /expenses/{id}` → `204`. The table does have `created_by` (FK to `users`, `ON DELETE SET
  NULL`): set it from the caller on create, never accept it in the body, and do not expose it in
  `Expense` JSON because the contract/TypeScript type does not include it. `PATCH` leaves
  `created_by` unchanged.
- `GET /expenses/summary` (`expenses:view`) — route **must be declared before** the
  `/expenses/{expense_id}` detail route (so `summary` is never parsed as an id). `date_from`/`date_to`
  default to the current month in business timezone; both provided together and valid: `from ≤ to`,
  span ≤ 366 days → `422` otherwise. Returns `ExpenseSummary`: `range`, `total_amount`,
  `transaction_count`, `by_category` (sorted by amount desc, `share_percent` = amount / total × 100,
  1 dp, sums to 100 ± 0.1), `monthly` (up to 12 months ending with the month of `date_to`, in
  chronological order as the frontend expects — check the existing mock/UI ordering; `month` =
  `YYYY-MM`).

### 8.5 M5 — Imports (tables: `import_jobs` + all target tables)

Routes and rules from `API_CONTRACT.md §9.6`:
- **Upload** `POST /imports` (`imports:manage`, multipart `file` + `entity_type`): accept `.csv`,
  `.xlsx`, `.xls` only; enforce `10 MB` (→ `413`) before reading the whole body; parse only the
  first worksheet, first row = header; max 5,000 data rows (→ `422`); empty/unparseable/wrong header
  → `422 IMPORT_FILE_INVALID`. Store the raw file privately with a server-generated `storage_key`
  (never derive the key from the client filename; `file_name` is display-only). Insert `import_jobs`
  with `status = 'uploaded'`, `file_name`, `file_type`, `file_size_bytes`, `storage_key`,
  `created_by = caller`. Parse headers → set `mapping_required` (or `failed` without leaving a
  partial job for invalid files). Return `201 ImportJob`. `ImportJob` JSON **never** includes
  `storage_key`, `column_mapping` or `validation_result`. Existing frontend `ImportJob` type lacks
  `skipped_rows`/`failed_rows`; do not add fields to the API response unless the contract is updated
  (they remain DB columns and appear in `ImportResult`).
- **Preview** `GET /imports/{job_id}/preview`: read the stored file; return `job_id`, `entity_type`,
  `columns` (header strings), `sample_rows` (first ≤ 10 data rows as objects keyed by header),
  `total_rows`. No DB persistence of samples.
- **Validate** `POST /imports/{job_id}/validate` body `{mapping}`: validate required system fields per
  entity (`mapping.<field>` in `details` on missing mapping → `422`); parse rows using the mapping;
  validate types, required values, enums, dates, decimals, row-level business rules; detect
  duplicates (product `sku` ignoring case; expense category name ignoring case as needed; sale `sku`
  must exist in this business). Store `column_mapping` (JSON), `validation_result` (JSON:
  `{status, summary:{total_rows, valid_rows, error_rows, duplicate_rows}, issues, duplicates, rows}`),
  counts on the job, status `validated` if ≥1 valid row else `failed`. `rows` includes all
  error/duplicate rows and at most 200 valid rows; `issues`/`duplicates` follow the TypeScript shapes
  (row numbers are spreadsheet rows: header = 1, first data row = 2; duplicates reference
  `existing_record_id` inside the same tenant or null). Return `200 ImportValidationResult` with
  `job_id`, `status`, `summary`, `issues`, `duplicates`, `rows`. No target-table writes occur here.
- **Commit** `POST /imports/{job_id}/commit` body `{mapping, duplicate_strategy}`: strategy `skip`
  (default) / `update` / `fail`. Single transaction: lock the job row `FOR UPDATE`; require
  `status = 'validated'` else `409 INVALID_STATE` (a `completed` job can never commit twice);
  re-validate with the submitted mapping inside the transaction (latest validation stored on the
  job); `fail` with any duplicate aborts the whole transaction with `409 CONFLICT` + `details`;
  otherwise apply rows:
  - products → create (or update by SKU) product rows; set `is_active = 1`, `created_by = caller`;
    for new products with stock > 0 record an `opening` movement with `reference_type = 'import'` and
    `reference_id = job.id`; category matched/created by name in this business;
  - expenses → create (or update by key) expense rows; category matched by name, created when
    missing;
  - sales → create through the same sale service as `POST /sales` (invoice allocation, snapshots,
    completed stock deduction, `sale` movements, notifications); stock shortages or row failures are
    counted per policy below.
  Update job counts (`imported_rows`, `skipped_rows`, `failed_rows`, etc.), set `status = 'completed'`,
  `completed_at = now`, store the validation JSON, and return `200 ImportResult` (`job_id`,
  `status`, `imported_rows`, `skipped_rows`, `failed_rows`, `completed_at`, optional `errors`).
  Re-validation must make the commit's row-failure policy deterministic; **the contract does not
  specify whether a mid-commit row failure (e.g. insufficient stock for an imported sale) aborts the
  whole transaction or is counted in `failed_rows`** — see the mapping doc open questions; decide with
  the contract owner before coding commit. An unexpected DB error rolls back everything and marks the
  job `failed` with a safe `error_message` (and `completed_at`), never a stack trace.
- **History / get**: `GET /imports` paged `ImportJob[]` filtered by `entity_type`, `status`, newest
  first (`ix_impjob_history` / `ix_impjob_status`); `GET /imports/{job_id}` scoped. Raw files are
  cleaned by a separate retention job only after the job is completed/failed.

### 8.6 Stock notifications (part of M2/M3, exposed in M8)

- Trigger: after a stock-changing operation results in a product being `out_of_stock` or `low_stock`,
  create notifications in the **same transaction**.
- Fan-out: one row per active member of the business (all roles have `notifications:view`; filter
  `business_members.status = 'active'`). `user_id` = the member, `type = 'out_of_stock'` or
  `'low_stock'`, `title`/`message` concise and safe, `link = '/dashboard/inventory'` (internal path
  only). Broadcast rows (`user_id IS NULL`) are not used by v1 flows.
- Dedupe: `dedupe_key = '{type}:{product_id}:{YYYY-MM-DD}'` where the date is the **business-local
  calendar day** in `businesses.timezone` (recommended resolution of **PENDING DECISION API-07**;
  confirm before launch). Use `ux_notif_dedupe (business_id, user_id, dedupe_key)`; a duplicate insert
  is skipped per recipient without failing the business transaction.
- Only `low_stock` and `out_of_stock` generation is specified in v1. `import_completed`,
  `report_ready`, `assistant`, `system` are valid enum values but **no v1 trigger is defined** — do
  not emit them without a contract update.

### 8.7 M6 — Dashboard, reports, exports (read-only; no new tables)

- **Dashboard** `GET /businesses/{id}/dashboard/overview` (`dashboard:view`): `preset` required
  (`today | 7d | month | custom`); resolve `today` in the business timezone; validate custom
  (`from`/`to` required, `from ≤ to`, `to ≤ today`, span ≤ 366 days) → `422` with `details[].field`.
  Compute per `API_CONTRACT.md §8` and the formulas in `DATABASE_ARCHITECTURE.md §5.3`:
  `total_revenue = SUM(net_amount)` of **completed** sales in range; `net_profit = revenue − COGS −
  expenses` where COGS is `SUM(sale_items.quantity * sale_items.unit_cost)` for those sales;
  `total_expenses = SUM(amount)` of expenses in range; `total_orders = COUNT(completed sales)`;
  `products_in_stock` = active products with `current_stock > 0` (or per frontend mock semantics —
  confirm the denominator hint format: `"of N active SKUs"`). Previous period = equal-length window
  immediately before; previous 0 → `change_percent = 0`, `trend = "flat"`; `|change| < 0.05` → flat;
  `change_percent` rounded to 1 dp.
  `sales_trends`: rolling windows anchored on today independent of the range — `daily` 14 points
  (today−13 … today), `weekly` 8 seven-day buckets ending today, `monthly` 6 calendar months ending
  this month; each `label` display-ready.
  `period_comparison`: buckets covering the range — per day when span ≤ 31 days, per week when ≤ 180,
  otherwise per month; `profit = revenue − expenses` (operating view, excludes COGS).
  `top_products`: completed-sale item aggregates by revenue (define cap — align with DashboardOverview
  mock, e.g. top 5; if unspecified follow the existing mock data), `share_percent` = product revenue /
  total item revenue × 100. `category_sales`: same split by category (uncategorised bucket label needs
  a defined label; if none, use the existing UI's convention; note as open question). `inventory_status`
  from active products. `low_stock_alerts` (same source as inventory summary). `recent_transactions`:
  up to 8 most recent sales in the selected range (or overall if none in range), newest first, with
  `items_count`. `insights`: deterministic backend rules pipeline (inventory/sales/profit/expense/
  general) with stable ids like `ins-1`; `insights_source = "ai"` when produced by the backend; never
  `"demo"`. `generated_at` = now UTC; `currency` from business; `range.label` display-ready.
- **Reports** (`analytics:view`): `sales`, `profit-loss`, `expenses`, `product-performance`,
  `inventory`, `monthly-comparison` plus `export`. Parameter resolution: no params → last 30 days;
  `preset` overrides; `group_by` default day for ≤31 days, week for ≤180, month otherwise; validation
  identical to dashboard (custom required, `from ≤ to`, `to ≤ today`, span ≤ 366 days). Every report
  document contains **all** summary keys, table columns, totals and chart series listed in
  `API_CONTRACT.md §10.2`, plus `notes` (`[]` allowed, e.g. the sample "Figures use completed sales
  only."). `inventory` ignores date params and echoes today's date in `range` with `group_by = "day"`.
  `monthly_comparison` takes `months` 1–24 (default 6), calendar months ending with the current month,
  `range.group_by = "month"`. `summary[].change_percent` compares with the immediately preceding
  equal-length window (omit/null when not meaningful, e.g. inventory). Chart series data are JSON
  numbers aligned with labels; table money cells are 2-dp strings; percentages follow the contract.
- **Export** `GET /reports/{report_type}/export` (`analytics:view`, `format=pdf|xlsx`, report params):
  validate `report_type` against the six enum values (`422` otherwise); generate the file on demand
  with reportlab (`pdf`) or openpyxl (`xlsx`); return `ExportResult { report_type, format, file_name,
  download_url, expires_at }` with a short-lived (proposed 15 min) signed `download_url` and
  `file_name` like `profit-loss-2026-11-27_2026-12-26.pdf`. **No new table or artefact registry**
  exists: prefer `download_url` pointing to a signed backend download endpoint that regenerates the
  report on demand; if temporary object storage is used instead, the object key must be signed,
  private, short-lived, cleaned up by expiry, and must not require a schema table. Exports do not
  record an `audit_logs` row in v1 unless DB-02 selects it.

### 8.8 M7 — AI assistant (tables: `assistant_conversations`, `assistant_messages`)

- **Privacy boundary:** every query filters `business_id = :b AND user_id = :caller`; messages are
  reachable only via an owned conversation. Another member's conversation id → `404`.
- `GET /assistant/conversations` (`assistant:use`) — own conversations, newest `updated_at DESC`,
  `search` contains on `title`, paginated. `AssistantConversation` includes `last_message_preview`
  (derive from the latest message's first ~120 chars; not stored) when the frontend expects it; if
  the preview is expensive use a page-scoped lateral/subquery, not N+1.
- `GET /assistant/conversations/{id}` — own conversation + `messages` ordered `created_at ASC, id
  ASC`, each mapped to `AssistantMessage`; `metadata` is included when any of `source`, `provider`,
  `model`, `intent`, `data_as_of` is non-null.
- `POST /assistant/messages` — body `{conversation_id?, message, language}`; validate `message`
  trimmed 1–2000, `language ∈ en|bn`; `conversation_id` null creates a conversation with `title` =
  first ~60 characters of the message (single line) and `language`; existing id must be owned, else
  `404`. Persist the user message (`role='user'`, `content`, `language`, `status='complete'`,
  `created_at`). Build grounded context **only from this business's data** (sales, expenses,
  inventory, products) with an explicit `data_as_of` snapshot time; compute deterministic figures in
  Python/SQL, then call the provider adapter (outside the open DB transaction where possible).
  - Success: persist the assistant message (`role='assistant'`, `status='complete'`, `source='llm'`
    or `'rules'`, `provider`, `model`, `intent`, `data_as_of`), bump conversation `updated_at`;
    return `201 AssistantReply` with `user_message`, `assistant_message` (including `metadata`),
    `suggested_follow_ups` (ephemeral; **not stored**). Never return `metadata.source = "demo"` from
    the real API. If the provider is not configured, the adapter must fail closed with `503` (do not
    silently return fake "demo" content).
  - Provider failure/unavailable: return `503 AI_PROVIDER_UNAVAILABLE`; ensure the stored **user
    message** has `status = 'failed'` and **no assistant message** is inserted. The frontend shows the
    failed user message. Rate limit → `429 RATE_LIMITED`.
  - Also reject/ignore any request fields trying to set `business_id`, `user_id`, `metadata` or
    `status`.
- `DELETE /assistant/conversations/{id}` — owned only; `204`; `assistant_messages` cascade at the DB.
  No PATCH/rename and no message edit/delete endpoints in v1.

### 8.9 M8 — Audit, admin, notifications UI, billing gate

- **Notifications endpoints** (`notifications:view`) — implemented once stock notifications exist:
  - Visibility predicate for all queries: `business_id = :b AND (user_id = :caller OR user_id IS
    NULL)`. Effective read state = receipt `read_at`; effective dismissed state = receipt
    `dismissed_at`. Dismissed rows are excluded from list and badge.
  - `GET /notifications` — paged, newest `created_at DESC` (tie-break `id`), filters `is_read`
    (`true` = receipt `read_at IS NOT NULL`, `false` = no receipt or `read_at IS NULL`), `type`.
    Map to `Notification`: `id, business_id, user_id, type, title, message, link, is_read, created_at,
    read_at`.
  - `GET /notifications/badge` — `unread_count` = count of visible, non-dismissed, unread; `latest` =
    the 5 most recent visible, non-dismissed notifications newest first (read or unread).
  - `POST /notifications/{notification_id}/read` — find a visible notification by id + business; else
    `404`. Upsert `notification_receipts` with `read_at = NVL(existing read_at, now)`; return
    `200 Notification` (`is_read=true`, `read_at` set). Idempotent. A broadcast receipt is per caller.
  - `POST /notifications/read-all` — for every visible, non-dismissed, currently unread notification,
    upsert a receipt with `read_at = now`; return `{ "updated_count": n }` where `n` counts rows that
    changed unread → read (do not count already-read rows).
  - `DELETE /notifications/{notification_id}` — visible check first. Targeted to the caller: delete
    the notification row (receipts cascade) → `204`. Broadcast (`user_id IS NULL`): do **not** delete
    the row; upsert the caller's receipt with `dismissed_at = now` and `read_at = NVL(read_at, now)`
    → `204`; other members are unaffected. (Repeating delete on a broadcast stays `204`; a targeted
    row already deleted returns `404`.)
  - Do not expose another member's notifications or receipts under any endpoint.
- **Audit** (`audit_logs` exists from M1) — coverage, retention and read API are **PENDING DECISION
  DB-02**. Do not build `/audit` endpoints or an admin audit console. Provide an internal helper that
  writes an audit row inside the caller's transaction using `business_id`, `actor_user_id` from the
  request context, `action`, `entity_type`, `entity_id`, optional `summary`, JSON `changes`,
  `request_id`, `ip_address`; never passwords, tokens, invite hashes or full bodies. Sensitive action
  candidates for when DB-02 is approved: auth changes, business settings, member role/invite/remove,
  product/category deletes, refunds, import commits, exports. Record the open decision in the
  milestone sign-off rather than inventing it.
- **Billing** — do **not** create `plans`, `subscriptions` or `billing_invoices`, endpoints, feature
  gates or provider SDK code until **PENDING DECISION DB-01** is approved.
- **Ops/admin**: `manage.py` commands for expired token/password-reset cleanup and raw import-file
  retention; structured logging with `request_id`; health endpoint if deployment needs one (not in
  the frontend contract). No `django.contrib.admin`.

---

## 9. Cross-cutting service rules

### 9.1 Time zones and business-local dates

- Store timestamps as `TIMESTAMP WITH TIME ZONE`; app timezone UTC. Convert with `zoneinfo` from
  `businesses.timezone` for:
  - "today" (sale_date default, future-date validation, expense_date validation, dashboard/report
    defaults and boundaries);
  - `occurred_at` date filters (convert local day bounds to UTC instants);
  - invoice month in `{invoice_prefix}-{YYYYMM}-{seq}`;
  - stock `dedupe_key` day (recommended API-07);
  - monthly buckets in reports/expenses summary.
- Never use Oracle `SYSDATE`/`CURRENT_DATE` for business dates; default timestamps may use
  `SYSTIMESTAMP`/`timezone.now()`.
- `sale_date` and `expense_date` are business-local calendar dates at midnight. When storing a Python
  `date`, insert a midnight `datetime` and assert `col = TRUNC(col)` (the `ck_*` constraints).

### 9.2 Money and rounding

- All money is `Decimal` ↔ `NUMBER(12,2)`. Line totals and totals are computed with Decimal; the
  API serializes with exactly 2 decimals. No binary floats in validation, storage, aggregation or
  rounding; never accept money values that overflow `NUMBER(12,2)` (validate max integer digits).
- `share_percent`/`change_percent`/`net_margin` are numbers with 1 decimal (JSON number, not string,
  per contract for KPI changes/percent cells where specified). `average_order_value` divides by
  count only when count > 0 (zero-safe).
- DB `CHECK` constraints enforce formula invariants (`ck_sales_net_formula`, `ck_sitem_line_calc`,
  `ck_sales_discount`, etc.); services must also validate before insert to return clean `422`s.

### 9.3 Transactions and concurrency

- Use `transaction.atomic()` around every multi-row write listed in `DATABASE_ARCHITECTURE.md §6`.
- Lock order to avoid deadlocks: sequence row → sale row → products ordered by `id` → notifications.
- Sale stock deduction, refund, manual movements, product delete, category delete, member role
  changes and import commit all need locks or race-safe constraints as described above.
- Reuse the same service function for a sale created via `POST /sales` and a sale created by import
  commit, and for product creation via API vs import (including opening stock movement).
- Do not call external services (LLM provider, email) while holding a DB transaction open where it
  can be avoided; persist the durable state first, then update on outcome.

### 9.4 Serialization notes per object

- `User`: `id, full_name, email, phone, avatar_url, created_at` (no password hash, no `is_active`,
  no `email_verified_at` unless contract adds it).
- `Business`: `id, name, business_type, currency, timezone, phone, address, logo_url,
  invoice_prefix, low_stock_threshold_default, created_at, updated_at`. No `is_active`.
- `BusinessMembership`: `id, business_id, user_id, role, status, is_default, created_at, business`
  summary. `BusinessMember`: `id, business_id, user, role, status, created_at` (invited rows blocked
  by API-01).
- `Product`: no `is_active`, no stock status field; `current_stock` integer. List `category` only
  with `include=category`; single GET always includes it.
- `Sale` includes `sale_items`; `SaleSummary` includes `items_count`. `SaleItem` includes snapshots
  `product_name`, `sku`, `unit_price`, `unit_cost`, `line_total`.
- `StockMovement` includes `product {id, name, sku}` when the contract says embedded (single create
  and list); `reference_type`/`reference_id` nullable; `created_by` from row.
- `ImportJob` never exposes `storage_key`/`column_mapping`/`validation_result`.
- `Notification` is per-caller projected (is_read/read_at from receipts); `user_id` stays in payload
  (`null` for broadcast).
- `AssistantMessage.metadata` is nested in JSON from flattened columns; omit null metadata.

---

## 10. Testing and verification requirements

Use `pytest` + `pytest-django` against a real Oracle test schema (see `ORACLE_SETUP.md §5.2`). The
existing frontend uses mock data only; backend tests are the first executable check of the contract.

**Required suites:**

1. **Contract smoke tests per endpoint** — status codes, envelope shape, field names and types for
   success and each documented error (table-driven from `API_CONTRACT.md`). Verify no extra keys in
   typed objects and no leaked columns (`password_hash`, `storage_key`, `*_token_hash`).
2. **Auth/session tests** — JWT claims (`sub`, `sid`, `exp`, `type`), expiry → `TOKEN_EXPIRED`,
   refresh rotation, reuse revokes the family *and the revocation persists* after the 401, logout only
   current family, password change keeps current family and revokes others, disabled user blocked,
   rate limiting returns `429` + `Retry-After`, forgot-password neutral for existing/unknown email,
   duplicate register → `409 EMAIL_ALREADY_EXISTS`.
3. **Tenant isolation suite** (at minimum every item in `TENANT_SECURITY_RULES.md §9`) — for every
   tenant endpoint: no token → `401`, non-member token → `404`, invited/suspended membership → `404`,
   active member with insufficient role → `403`, and cross-tenant object ids in paths/bodies (product,
   category, sale, expense, category, import job, conversation, notification, member) with the
   caller's own tenant URL → `404`. Verify body `business_id` is ignored.
4. **Membership/owner invariants** — last active owner cannot be demoted/removed/suspended; owner
   target returns `409 INVALID_STATE`; `owner` role in invite/update payloads → `422`; duplicate
   invite vs duplicate member conflicts; one default business per user (unique index).
5. **Catalogue & inventory** — case-insensitive SKU/category uniqueness; category delete nulls only
   that tenant's products; product delete blocked when sold; opening movement created on product
   create with stock; manual movement validation matrix (`in/out/adjustment`, note requirement,
   negative stock → `409 INSUFFICIENT_STOCK`, future `occurred_at` rejected); ledger vs balance
   reconciliation; concurrent stock decrements never oversell (two transactions on one unit → one
   wins, one `409`); low/out-of-stock notification dedupe within a business-local day.
6. **Sales** — totals/discount/net formulas and item snapshots; `unit_cost` taken from product not
   client; line price override; pending sale does not touch stock; future sale_date rejected;
   invoice format and uniqueness; concurrent invoice allocation yields distinct sequential numbers;
   insufficient stock on one line names `items[i].quantity`; refund restores stock exactly once,
   second refund → `409 INVALID_STATE`, non-completed refund → `409 INVALID_STATE`; transaction
   rollback leaves no orphan sale/items/movements when a line fails.
7. **Expenses** — category CRUD and `CATEGORY_IN_USE`; date/amount validation; summary math,
   defaults, validation and ordering.
8. **Imports** — extension/size/row-cap validation; preview columns/sample; required mapping errors;
   validate counts/issues/duplicates/row caps and no target writes; commit strategy `skip`/`update`/
   `fail`; double commit → `409 INVALID_STATE`; rollback on failure leaves no target rows; job
   history filters; `storage_key` never in responses.
9. **Dashboard/reports/exports** — range resolution in a non-UTC business timezone (e.g.
   `Asia/Dhaka`) including boundary day; all report keys present; totals tie to seeded transactions;
   previous-period math and zero-previous handling; export file generation and signed URL expiry;
   `insights_source != "demo"`.
10. **Assistant** — own-conversation scoping (same-business other member → `404`); title creation;
    messages persisted; provider failure → 503 with failed user message and no assistant message;
    `suggested_follow_ups` present in reply but not stored; no cross-tenant business data in context
    (assert provider prompt contains only business-scoped aggregate values).
11. **Notifications** — visibility (targeted only recipient, broadcast all), read idempotent, read-all
    count, broadcast dismiss per caller, targeted delete cascades receipts, another recipient's id →
    `404`, badge count excludes dismissed/read.
12. **Schema conformance** — after `migrate`, a verification test/command compares table, column,
    constraint, index, trigger and view names/types against `TABLE_SPECIFICATION.md` (19 tables, 1
    view, 34 FKs, 10 triggers, no extra tables except Django framework tables). Assert `VARCHAR2(36)`
    for ids, `NUMBER(12,2)` money, `TIMESTAMP WITH TIME ZONE` timestamps, ≤30-char names.
13. **Unicode** — insert/read Bangla text and `৳` through the ORM; JSON CLOB `IS JSON` accepts
    unicode payloads.
14. **Pagination/filter/sort** — shared test helper verifies defaults, clamping, out-of-range page,
    invalid sort `422`, ignored unknown params, and `total_pages` calculation across resources.

**Definition of done per milestone:** endpoints merged, `pytest` green against Oracle, no failing
lint/type checks configured for the backend, `sqlmigrate` reviewed where migrations change, this
handoff/mapping/changelog updated for any approved change, and a short milestone note listing which
pending decisions still gate UI wiring.

---

## 11. Build order and gating decisions

| Phase | Deliverable | Hard blockers / gates |
| --- | --- | --- |
| 0 | `backend/` scaffold, pinned requirements, settings split, custom exception handler/envelope, request-id middleware, Oracle connection via env; run `migrate` on local `BIZMIND_USER` | Oracle schema provisioned per `ORACLE_SETUP.md`; no secrets committed |
| 1 | Complete 19-table + view + trigger migration set; schema conformance test; custom `users` model | Spec mismatch → stop and fix migration, never hand-patch DB |
| 2 | Auth + sessions + businesses + members + profile (M1) | API-01 blocks the non-user invite response; API-02 blocks acceptance/re-invite endpoints and expiry UX (storage can be implemented and unit-tested); API-03 blocks suspend; API-06 blocks reset completion and email verification |
| 3 | Categories, products, inventory, stock notifications service (M2) | API-07 recommended business-local day (confirm); API-04 does not block because no endpoint touches `is_active` |
| 4 | Sales, refunds, invoices, invoice PDF (M3) | None beyond schema; on-demand PDF only |
| 5 | Expenses & summary (M4) | None |
| 6 | Imports upload/preview/validate/commit/history (M5) | Row-failure policy at commit needs contract clarification (see mapping doc) |
| 7 | Dashboard, reports, exports (M6) | None; deterministic insight catalog to be agreed with frontend labels |
| 8 | Assistant (M7) | Provider + credentials decision; must fail closed 503 when unconfigured |
| 9 | Notifications endpoints; audit helper; ops commands (M8) | DB-02 gates audit read/retention/coverage; DB-01 gates all billing |

**Go/no-go for start:** Codex can start Phase 0–4 immediately because the schema, auth/tenancy,
catalogue, inventory, sales and expenses contracts are complete. Non-user invitation responses
(API-01), invitation acceptance (API-02), product/business deactivation (API-04/API-05), password
reset completion (API-06), suspend membership (API-03), billing (DB-01) and audit behaviour (DB-02)
must not be invented; implement only what the contract and schema define and flag them in the
milestone notes.

---

## 12. Prohibited changes (hard rules)

1. **No frontend source changes** — no edits under `frontend/` for backend work. The frontend already
   consumes `API_CONTRACT.md`; if a field seems wrong, raise it, do not patch the frontend.
2. **No schema redesign** — do not rename tables/columns/constraints/indexes, add columns/tables
   (including `sessions`, `token_blacklist`, `report_exports`, `assistant_follow_ups`,
   `notification_reads`, `plans`/`subscriptions`/`billing_invoices`), change types, or add surrogate
   primary keys. Changes require updating `TABLE_SPECIFICATION.md` + `FINAL_ERD.md` +
   `DATABASE_CHANGELOG.md` and approval first.
3. **No raw or ad-hoc DDL** against Oracle outside reviewed migrations; no `managed = False`
   models to dodge migration state; no manual `CREATE TABLE` in app startup.
4. **No tenant bypass** — never accept `business_id` from request bodies/queries as authority, never
   query a tenant table without a tenant predicate or record-ownership filter, never rely on the UI
   permission map.
5. **No duplicate or auto-generated constraint names** — Django auto-names can exceed 30 characters
   or differ from the spec; declare explicit names and skip extra single-column FKs on composite
   children.
6. **No silent assumption on PENDING DECISIONS** (DB-01, DB-02, API-01…API-07) or unresolved
   contract questions; document the assumption in the changelog/mapping doc and get approval instead.
7. **No secrets in code/docs/commits** — real credentials, tokens, wallet files, `.env` files and
   dump files never enter the repository; tests use synthetic data only. Never return `password_hash`,
   `*_token_hash` values or `import_jobs.storage_key` from any endpoint; never log raw refresh
   tokens, invite tokens, reset tokens or authorization headers.
8. **No unapproved dependencies** — stick to the approved stack in §2; no Celery/Redis requirement,
   no admin site, no ORM/framework swap, no second JWT/PDF/spreadsheet/AI SDK without approval.
9. **No destructive business delete** — never `DELETE FROM businesses` via cascades or raw SQL; only
   the controlled purge order in `RELATIONSHIP_CONSTRAINTS.md §6` after API-05 approval.
10. **No cross-tenant references in writes** — validate every foreign id (`category_id`,
    `product_id`, `items[].product_id`, `conversation_id`, `notification_id`, `member_id`) inside
    the resolved business before use, even though composite FKs are a backstop.
11. **No contract drift** — do not add endpoints, response keys, report keys, enum values, or error
    codes not in `API_CONTRACT.md`; coordinate contract changes through the documented change process.
12. **No leaked internals** — error messages must not contain SQL, stack traces, file paths, cross-
    tenant ids, tokens or credentials; `meta.request_id` is the only correlation surface.

---

## 13. Quick reference — environment and commands (expected, not yet executed)

```text
# Backend (to be created under backend/)
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
# env vars set locally from shell/secret store: DJANGO_SETTINGS_MODULE, DJANGO_SECRET_KEY,
# BIZMIND_DB_DSN, BIZMIND_DB_USER, BIZMIND_DB_PASSWORD, BIZMIND_JWT_SIGNING_KEY, ...
python manage.py makemigrations
python manage.py sqlmigrate <app> 0001   # inspect Oracle DDL against the specs
python manage.py migrate
pytest
```

- Never run `migrate --run-syncdb`; every table must be owned by a migration.
- Before any release, re-run the schema verification queries in `ORACLE_SETUP.md §7` and diff
  `user_constraints`/`user_indexes`/`user_triggers`/`user_views` against `TABLE_SPECIFICATION.md`.
- Contract changes are coordinated through `API_CONTRACT.md §12`; pending decisions are tracked in
  `DATABASE_ARCHITECTURE.md §9`, `database/TABLE_SPECIFICATION.md §24` and
  [`docs/API_DATABASE_MAPPING.md`](./API_DATABASE_MAPPING.md).

---

*End of Codex Backend Handoff.*

