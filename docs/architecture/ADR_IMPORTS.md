# ADR: Import Processing

Status: Approved baseline.

Imports follow upload → preview → validate → commit. Files are private and referenced by opaque storage keys. Validation output is bounded and tenant-scoped. For `duplicate_strategy=fail`, commit is all-or-nothing in a transaction. A retry of a committed job is a conflict; a failed validation is not commit-ready.

The API must define whether non-fail duplicate strategies permit deterministic row-level failures or abort the complete commit. This is the last import-specific blocking decision.
