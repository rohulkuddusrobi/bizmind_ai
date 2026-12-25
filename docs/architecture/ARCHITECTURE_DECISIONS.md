# BizMind AI — Architecture Decisions

Status: Approved baseline; implementation has not started.

## Authority

Django models and Django migrations are the authoritative schema source. Existing ERD, table and SQL documents describe that schema and must not diverge from reviewed migrations. Existing Next.js routes, TypeScript types and API envelopes remain compatibility constraints.

## Approved baseline

- Backend: Django 5.2 LTS, Django REST Framework and python-oracledb under `backend/`.
- Database: Oracle Database 26ai Free locally; Oracle Autonomous Database in production.
- API: `/api/v1`, no trailing slash, existing success/error envelopes preserved.
- Authentication: short-lived in-memory access JWT; rotating hashed refresh tokens in Secure, HttpOnly, SameSite cookies; CSRF and explicit CORS allowlist.
- Tenancy: every business query is membership-scoped; a frontend `business_id` is never authorization.
- Data integrity: tenant-safe composite constraints plus service-layer authorization.
- Historical data: soft deactivation by default; controlled purge only after a separate approved workflow.
- Financial history: completed sales are immutable; refunds create reversal records and inventory movements.
- Imports: upload, preview, validate and commit; default all-or-nothing commit for `duplicate_strategy=fail`.
- Storage: private object-storage abstraction with opaque Oracle `storage_key` metadata.
- AI: provider-neutral service interface, tenant-scoped context, quotas, timeouts and token budgets.

## Remaining gates

Before implementation, validate Django 5.2/Oracle behavior for composite keys, exact timestamp and CLOB types, function indexes, views, triggers, constraint names and reversible migrations. Any incompatibility requires an owner-approved ADR amendment.
