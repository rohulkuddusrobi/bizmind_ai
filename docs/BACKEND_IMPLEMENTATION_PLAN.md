# Backend Implementation Plan

| Phase | Django apps / scope | Required tests and gate |
|---|---|---|
| 1 | Project settings, Oracle connection, migration conventions, envelopes | Oracle connection/config tests; migration dry review |
| 2 | `accounts`: custom user, JWT, refresh rotation, password flows | auth, reuse, CSRF, throttling tests |
| 3 | `tenancy`: businesses, memberships, invitations | cross-tenant, role, last-owner tests |
| 4 | `catalog`: categories and products | composite FK, uniqueness, deactivation tests |
| 5 | `inventory`: stock movements and stock view | locking, ledger, negative-stock tests |
| 6 | `sales`: sales, items, sequences, refunds | atomicity, idempotency, reversal tests |
| 7 | `expenses`: categories and expenses | tenant, role and decimal tests |
| 8 | `imports`: private storage, preview, validation, commit | size, tenant, atomicity and retry tests |
| 9 | dashboard/reports | date-range, timezone, aggregate and pagination tests |
| 10 | notifications and audit instrumentation | recipient isolation and audit event tests |
| 11 | assistant provider abstraction | timeout, quota, redaction and tenant-context tests |
| 12 | frontend API integration | envelope, auth, empty/error/loading compatibility |
| 13 | hardening | Oracle schema inspection, rollback, performance and security tests |

Each phase depends on all previous phases and is accepted only after its API, transaction and tenant-isolation tests pass.
