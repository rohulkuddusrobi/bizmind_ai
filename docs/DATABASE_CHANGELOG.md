# Database Specification Changelog

## Architecture freeze baseline

- Django models and migrations are now the declared schema authority.
- Oracle-specific objects must be created through reviewed reversible migrations.
- Oracle 26ai Free is the local target; the older 19c-compatible SQL wording in `DATABASE_DESIGN.md` is a compatibility baseline, not a separate authority.
- The 19 application tables and the stock-status view remain in scope.
- Composite tenant-safe relationships, function-based uniqueness, CLOB JSON checks, timestamp-with-time-zone columns, triggers and views require Oracle migration validation.
- Audit storage is in the initial schema; audit UI/read API and retention details remain deferred until documented before production.

This changelog records architecture decisions only. It does not represent executed migrations or created Oracle objects.
