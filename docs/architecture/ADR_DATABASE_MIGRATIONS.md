# ADR: Django Migrations and Oracle Objects

Status: Approved baseline; Oracle validation gate remains.

Ordinary tables and constraints are represented by Django models and migrations. Reversible `RunSQL` (with explicit reverse SQL) is used for Oracle-specific objects: composite foreign keys, function-based unique indexes, exact CLOB `IS JSON` checks, views, triggers and any type alteration Django cannot express safely.

Do not allow accidental single-column foreign keys where `(entity_id, business_id)` is required. Parent composite unique keys must be created before dependent composite foreign keys. Pin table, column, constraint and index names and keep them within Oracle identifier limits.

The initial migration set includes the 19 application tables and required framework tables. It must be inspected against Oracle before any application milestone is accepted.
