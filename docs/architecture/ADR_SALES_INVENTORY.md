# ADR: Sales, Refunds and Inventory

Status: Approved baseline.

Completed sales are immutable financial history. A refund is an explicit, idempotent reversal operation that records its own state and stock movements; it does not rewrite the original sale. Sale creation, invoice-number allocation, stock validation and stock movement creation execute in one transaction with row locks. Completed sales cannot create negative stock by default.

Draft/reservation behavior, partial refunds and exact refund states must be frozen in the API compatibility specification before sales endpoints are implemented. Constraint violations must map to safe API conflict codes rather than expose Oracle errors.
