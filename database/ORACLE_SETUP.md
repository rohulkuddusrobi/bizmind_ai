# BizMind AI — Oracle Database Setup

| | |
| --- | --- |
| **Status** | Local development provisioning and production migration guide |
| **Local target** | Oracle Database 26ai Free, pluggable database `FREEPDB1`, schema/user `BIZMIND_USER` |
| **Production target** | Oracle Autonomous Database (future), dedicated application schema |
| **Safety** | This document contains **no passwords, secrets, wallet contents or connection strings with credentials**. Substitute every placeholder interactively |

> Codex and developers must not create application objects by hand in a shared or production schema.
> After initial user provisioning, schema objects are created by reviewed Django migrations using the
> SQL in [`TABLE_SPECIFICATION.md`](./TABLE_SPECIFICATION.md). See §8.

---

## 1. Local topology

```text
Oracle Database 26ai Free instance
  └── CDB$ROOT (container database)
        └── FREEPDB1 (pluggable database used by BizMind AI)
              └── BIZMIND_USER (application schema / owner of all BizMind tables)
                    ├── 19 tables + 1 view (application objects)
                    ├── 10 updated_at triggers
                    └── Django framework tables (created by migrations)
```

- Oracle Database 26ai Free is a **development / evaluation** database. It has resource and data-volume
  limits imposed by the Free edition; production runs on Autonomous Database (or a separately licensed
  Oracle deployment approved by operations).
- `BIZMIND_USER` is a dedicated schema and login user for the application. Do **not** install tables in
  `SYS`, `SYSTEM` or another application's schema, and never run Django with `SYSDBA`.
- `FREEPDB1` is the default pluggable database created by the Free installer. Confirm the actual PDB
  name on your installation (`SHOW PDBS` as `SYSDBA`).
- Local hostname `localhost`, listener port `1521` and service name `FREEPDB1` are the defaults; verify
  with your listener status.

---

## 2. Prerequisites and environment

| Item | Requirement |
| --- | --- |
| Oracle software | Oracle Database 26ai Free installed and running locally |
| SQL client | SQL*Plus, SQLcl, Oracle SQL Developer or Database Actions (any one) |
| Python | 3.12.x (same version used by the Django backend) |
| Oracle driver | `python-oracledb` (installed as part of the backend stack, not in this documentation task) |
| Character set | Database character set must be `AL32UTF8` so Bangla text and `৳` are stored without loss |
| Time zone | Prefer the database/OS in UTC for production; all `TIMESTAMP WITH TIME ZONE` values preserve their instant regardless of session time zone |

Environment variables (names only; values are local secrets and never committed):

| Variable | Purpose | Example non-secret value |
| --- | --- | --- |
| `BIZMIND_DB_DSN` | python-oracledb / Django Easy Connect or TNS alias | `localhost:1521/FREEPDB1` |
| `BIZMIND_DB_USER` | Application schema/user | `BIZMIND_USER` |
| `BIZMIND_DB_PASSWORD` | Password for `BIZMIND_USER` | set locally only — never commit |
| `TNS_ADMIN` | Wallet/TNS directory on Autonomous Database | path managed by ops |
| `ORACLE_HOME` | Oracle client/server home if `sqlplus` is not on `PATH` | installation path |
| `BIZMIND_DB_TEST_USER` | Optional dedicated test schema/user | `BIZMIND_TEST` |

The frontend's `.env.local` is unrelated; backend secrets belong in the backend environment or a
secret manager, never in the repository or in this folder.

---

## 3. Verify the local database and PDB

Run as a DBA only for verification/provisioning (`SYSDBA` or an account with DBA privileges). These
commands do not contain secrets.

```sql
-- Connected as SYSDBA to the CDB/PDB host
SHOW PDBS

-- Open the PDB read-write if it is not already open
ALTER PLUGGABLE DATABASE FREEPDB1 OPEN;
ALTER PLUGGABLE DATABASE FREEPDB1 SAVE STATE;

ALTER SESSION SET CONTAINER = FREEPDB1;

SELECT name, open_mode FROM v$pdbs;

SELECT parameter, value
  FROM nls_database_parameters
 WHERE parameter IN ('NLS_CHARACTERSET', 'NLS_NCHAR_CHARACTERSET', 'NLS_TIME_TZ_FORMAT');
```

Expected: `FREEPDB1` is `READ WRITE`; `NLS_CHARACTERSET` is `AL32UTF8`. If it is not `AL32UTF8`, stop
and recreate/fix the database before loading unicode business data (changing character set after data
exists is an invasive DBA operation).

Check the listener from the OS (service name should be `FREEPDB1`):

```text
lsnrctl status
```

A `sqlplus` OS authentication test (no password) can be:

```text
sqlplus / as sysdba
```

then run the SQL above.

---

## 4. Create the tablespace, schema, and grants

Choose one of these paths for local development:

- **Recommended:** dedicated tablespace `BIZMIND_DATA` for application objects.
- **Quick local only:** use the existing `USERS` tablespace; skip `CREATE TABLESPACE` and replace
  `BIZMIND_DATA` with `USERS` in the user/quota statements. Do not use this shortcut for production.

Run the following as a DBA connected to `FREEPDB1` (for example `ALTER SESSION SET CONTAINER = FREEPDB1;`
after `sqlplus / as sysdba`). Replace the password placeholder interactively; do not paste real
passwords into scripts or shell history.

```sql
-- 1) Tablespace (recommended local path; omit if using the USERS shortcut)
--    Adjust size/autoextend limits for your laptop/disk. OMF / managed storage may create files
--    automatically; if your instance requires an explicit datafile path, use your DBA's standard.
CREATE TABLESPACE bizmind_data
  DATAFILE SIZE 100M
  AUTOEXTEND ON NEXT 100M MAXSIZE 2G;

-- 2) Application schema/user.
--    Create the user interactively from SQL Developer / Database Actions / SQLcl and supply a
--    strong unique password at the prompt. Do not store the password in a file.
--
--    CREATE USER BIZMIND_USER IDENTIFIED BY "<STRONG_UNIQUE_PASSWORD>"
--      DEFAULT TABLESPACE BIZMIND_DATA
--      TEMPORARY TABLESPACE TEMP
--      QUOTA UNLIMITED ON BIZMIND_DATA;

-- 3) Least-privilege grants for schema owner/migrations
GRANT CREATE SESSION,
      CREATE TABLE,
      CREATE VIEW,
      CREATE SEQUENCE,
      CREATE TRIGGER,
      CREATE PROCEDURE,
      ALTER SESSION
   TO BIZMIND_USER;

-- 4) Verify
SELECT username, default_tablespace, temporary_tablespace, account_status
  FROM dba_users
 WHERE username = 'BIZMIND_USER';

SELECT tablespace_name, bytes/1024/1024 AS mb, autoextensible, maxbytes/1024/1024 AS max_mb
  FROM dba_data_files
 WHERE tablespace_name = 'BIZMIND_DATA';

SELECT granted_role FROM dba_role_privs WHERE grantee = 'BIZMIND_USER'; -- expect no rows
SELECT privilege FROM dba_sys_privs WHERE grantee = 'BIZMIND_USER' ORDER BY privilege;
```

Notes:

- `QUOTA UNLIMITED ON BIZMIND_DATA` (or `USERS` for the shortcut) is required; without it table creation
  fails with an Oracle quota error.
- The user intentionally has **no** `DBA`, `CREATE ANY TABLE`, `DROP ANY TABLE` or other `ANY`
  privileges. All objects live in its own schema.
- `CREATE PROCEDURE` is included for reviewed PL/SQL in migrations/functions; it does not grant access
  to other schemas' objects.
- If Oracle Database 26ai Free requires `ALTER USER ... QUOTA` separately on your installation, grant the
  quota explicitly: `ALTER USER BIZMIND_USER QUOTA UNLIMITED ON BIZMIND_DATA;`.

Verify login as the application user (use SQLcl/SQL Developer or `sqlplus` with an interactive password
prompt; do not put the password on the command line if shell history is shared):

```sql
-- After connecting as BIZMIND_USER
SELECT USER AS current_schema, SYS_CONTEXT('USERENV', 'SERVICE_NAME') AS service_name FROM dual;

SELECT table_name FROM user_tables;    -- expect no BizMind tables initially
SELECT view_name  FROM user_views;     -- expect none initially
```

Expected: `CURRENT_SCHEMA = BIZMIND_USER`, `SERVICE_NAME = FREEPDB1`.

---

## 5. Backend connection configuration

### 5.1 python-oracledb connection

```python
import os
import oracledb

with oracledb.connect(
    user=os.environ["BIZMIND_DB_USER"],
    password=os.environ["BIZMIND_DB_PASSWORD"],
    dsn=os.environ.get("BIZMIND_DB_DSN", "localhost:1521/FREEPDB1"),
) as connection:
    with connection.cursor() as cursor:
        cursor.execute("SELECT USER, SYSTIMESTAMP FROM dual")
        print(cursor.fetchone())
```

- Pin the Python driver version with the backend requirements and verify it against Oracle 26ai Free
  during M1 bootstrap.
- Thin mode avoids a separate Oracle Client install; if your environment requires Thick mode (for some
  wallet/network configurations), set up the Oracle Client libraries and `init_oracle_client()` per
  python-oracledb docs. Do not mix connection modes ad hoc.
- Never print the DSN with embedded credentials or the password. Prefer separate `user`, `password`,
  and `dsn` values from environment/secret storage.

### 5.2 Django settings (template)

The backend uses Django's Oracle backend with `python-oracledb`. Do not hardcode values.

```python
import os

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.oracle",
        "NAME": os.environ.get("BIZMIND_DB_DSN", "localhost:1521/FREEPDB1"),
        "USER": os.environ["BIZMIND_DB_USER"],
        "PASSWORD": os.environ["BIZMIND_DB_PASSWORD"],
        "CONN_MAX_AGE": 60,
        "CONN_HEALTH_CHECKS": True,
        "OPTIONS": {
            # Optional: set only if your setup needs explicit driver parameters.
            # Do not include secrets here; values come from the environment.
        },
    }
}
```

- `NAME` is an Easy Connect string (`host:port/service_name`) or a TNS alias. `localhost:1521/FREEPDB1`
  is the local default. For Autonomous Database, `NAME` is the wallet TNS alias and `TNS_ADMIN` points to
  the wallet directory; configure wallet/TLS parameters exactly as required by the selected driver
  version and document any `OPTIONS` used in the backend repo.
- `CONN_MAX_AGE` and health checks prevent stale pooled sessions after a laptop sleep or database
  restart. Tune pool/connection limits for the deployment; do not build an ad-hoc connection pool in
  views.
- For local automated tests, use a separate test schema/user (`BIZMIND_TEST`) with the same grants and
  quota, or Django's test database configuration. Never run the test suite against the development
  schema containing real work, and never point tests at production.
- Ensure `NLS_LANG` / driver settings do not corrupt UTF-8 data; test inserting and reading Bangla text
  and `৳` in an integration test.

### 5.3 Runtime session rules

- Business-local "today" and date ranges are computed in Python with `zoneinfo` using
  `businesses.timezone`; never use Oracle `SYSDATE` / `CURRENT_DATE` for business dates.
- Use bind variables for all values (no string-built SQL). `business_id` is always a bound value.
- Store/return `TIMESTAMP WITH TIME ZONE` as absolute instants; serialise UTC ISO-8601 with `Z`.
- Calendar dates (`sale_date`, `expense_date`) are `DATE` at midnight (`TRUNC`) and serialized as
  `YYYY-MM-DD`; do not convert them through a timezone.
- Money is handled with `decimal.Decimal` / `NUMBER`; never float.

---

## 6. Oracle-specific objects and migrations

Schema ownership belongs to Django migrations, but several objects in the final schema are Oracle-specific
or not natively expressible as ordinary Django model fields. Codex must generate them inside reviewed
migrations (for example `migrations.RunSQL` with a matching reverse, or `SeparateDatabaseAndState` when a
state-only operation is needed):

| Object type | Examples | Migration approach |
| --- | --- | --- |
| Tables, columns, defaults, ordinary indexes, simple CHECK constraints | `users`, `products`, `ix_products_created` | Django model fields + `Meta.constraints`; create in `CreateModel`/`AddConstraint`/`AddIndex` |
| Single-column named foreign keys | `fk_sales_business`, `fk_sales_creator` | `ForeignKey(..., db_constraint=True)` with explicit `name=` so DB names match the spec |
| Composite tenant FKs | `fk_sitem_sale`, `fk_products_category`, `fk_notif_member`, `fk_asstmsg_conv`, etc. | `RunSQL` in the table's migration after the parent unique keys exist; reverse drops the FK by name |
| Composite UNIQUE parent keys | `uq_cat_tenant`, `uq_products_tenant`, `uq_sales_tenant`, `uq_expcat_tenant`, `uq_bm_business_user`, `uq_notif_tenant`, `uq_asstconv_tenant` | `UniqueConstraint(fields=[...], name=...)` or `RunSQL`; must exist before composite FKs |
| Composite primary keys | `document_sequences (business_id, doc_type)`, `notification_receipts (notification_id, business_id, user_id)` | Django 5.2 `CompositePrimaryKey` where practical, or reviewed `RunSQL` table/constraint definition; do not substitute a surrogate PK |
| Function-based unique indexes | `ux_users_email`, `ux_products_sku`, `ux_categories_name`, `ux_expcat_name`, `ux_bm_default`, `ux_bm_pending_email` | `RunSQL` `CREATE UNIQUE INDEX ...` (Django index API cannot express all expressions portably) |
| Named CHECK constraints | all `ck_*` | `CheckConstraint(condition=..., name=...)` or `RunSQL` |
| `CLOB ... CHECK (... IS JSON)` | `import_jobs.column_mapping`, `import_jobs.validation_result`, `audit_logs.changes` | `RunSQL` check constraint after column creation |
| View | `v_product_stock_status` | `RunSQL` `CREATE OR REPLACE VIEW`; reverse `DROP VIEW` |
| `BEFORE UPDATE` triggers | `trg_users_updated_at` ... `trg_asstconv_updated_at` | `RunSQL` PL/SQL block; reverse drops the trigger |
| Foreign keys to columns in composite relations | e.g. `sale_items.sale_id`/`product_id` | Declare `db_constraint=False` on the convenience `ForeignKey` if you need the ORM relation, and let `RunSQL` create only the composite FK; never leave an extra single-column FK |

**Critical Django pitfalls:**

1. **Do not let Django create duplicate or differently named constraints.** Set explicit constraint,
   index and FK names exactly as in `TABLE_SPECIFICATION.md`; do not rely on auto-generated names that
   may exceed 30 characters or differ from the source of truth.
2. **Do not leave Django's automatically created single-column FKs on composite children.** For example,
   `sale_items.sale_id` must not have both a single-column FK to `sales.id` and the composite
   `fk_sitem_sale`; declare convenience relations with `db_constraint=False` and create the composite FK
   via `RunSQL`. The final `USER_CONSTRAINTS` must match the spec, not contain extras.
3. **Unique keys before composite FKs.** A composite FK referencing `(id, business_id)` fails if the
   parent unique constraint/index has not been created yet. Order migrations or use a single reviewed
   migration.
4. **`CLOB` + `IS JSON` constraint.** Oracle syntax is `CHECK (column_name IS JSON)`; create after the
   column exists. Do not use `VARCHAR2` for JSON documents.
5. **Application-generated UUIDs.** `id` columns are `VARCHAR2(36)`; Django `UUIDField` maps to
   `VARCHAR2(32)`/`RAW(16)` depending on version/settings. Use an explicit `CharField(max_length=36)`
   or a custom field that produces `VARCHAR2(36)` and stores lower-case UUID strings; verify generated
   DDL. Prefer generating UUID v4 strings in Python (`uuid.uuid4()`) and storing `str(value)`.
6. **`updated_at` triggers vs `auto_now`.** If `auto_now` is used, Django sets `updated_at` in SQL; the
   trigger also sets it on UPDATE. Keep the trigger as the database guarantee and ensure Django does not
   overwrite with an older timestamp; explicit `updated_at = timezone.now()` is acceptable, but the
   trigger is canonical.
7. **RunSQL is not automatically reversible.** Provide a reverse SQL tuple for every RunSQL (drop FK,
   view, trigger, index) so migrations can roll back during development.
8. **No `managed = False` models for convenience.** Models should be managed so Django's migration
   graph owns the schema; use `db_table` to pin exact table names. If a model cannot express a DB object,
   add it through `RunSQL` in the migration and keep model state aligned.

---

## 7. Post-migration verification

After `python manage.py migrate`, run as `BIZMIND_USER`:

```sql
-- Expected application tables (19); framework tables are additional
SELECT table_name
  FROM user_tables
 WHERE table_name IN (
   'USERS','REFRESH_TOKENS','PASSWORD_RESET_TOKENS','BUSINESSES','BUSINESS_MEMBERS',
   'DOCUMENT_SEQUENCES','CATEGORIES','PRODUCTS','SALES','SALE_ITEMS',
   'EXPENSE_CATEGORIES','EXPENSES','STOCK_MOVEMENTS','IMPORT_JOBS',
   'NOTIFICATIONS','NOTIFICATION_RECEIPTS','ASSISTANT_CONVERSATIONS',
   'ASSISTANT_MESSAGES','AUDIT_LOGS')
 ORDER BY table_name;

-- Expected single view
SELECT view_name FROM user_views WHERE view_name = 'V_PRODUCT_STOCK_STATUS';

-- Expected foreign keys (compare to RELATIONSHIP_CONSTRAINTS.md; 34 total application FKs)
SELECT constraint_name, table_name, constraint_type, status
  FROM user_constraints
 WHERE constraint_type IN ('P','U','R','C')
   AND table_name IN ( ... the 19 tables ... )
 ORDER BY table_name, constraint_type, constraint_name;

-- Expected triggers (10)
SELECT trigger_name, table_name, status
  FROM user_triggers
 WHERE trigger_name LIKE 'TRG_%'
 ORDER BY trigger_name;

-- Function-based indexes and all indexes
SELECT index_name, table_name, uniqueness, index_type
  FROM user_indexes
 WHERE table_name IN ( ... the 19 tables ... )
 ORDER BY table_name, index_name;

-- Check for unintended duplicates / single-column FKs on sale_items, notification_receipts, etc.
SELECT table_name, constraint_name, constraint_type
  FROM user_constraints
 WHERE constraint_type = 'R'
   AND table_name IN ('SALE_ITEMS','NOTIFICATION_RECEIPTS','PRODUCTS','EXPENSES',
                      'STOCK_MOVEMENTS','NOTIFICATIONS','ASSISTANT_CONVERSATIONS','ASSISTANT_MESSAGES')
 ORDER BY table_name, constraint_name;
```

Every name must match the specification (Oracle stores unquoted identifiers in upper case; APIs use
lower-case JSON/database identifiers). If any object is missing, extra, or named differently, fix the
migration rather than patching the database by hand.

Also verify `NLS_CHARACTERSET = AL32UTF8`, insert/read a Bangla string and `৳` through the ORM, and run
the backend tenant-isolation test suite (see [`TENANT_SECURITY_RULES.md`](./TENANT_SECURITY_RULES.md)
§9).

---

## 8. Change control and production migration

### 8.1 Change control

1. Update the Django schema authority first: the affected models and migrations. Then update
   `TABLE_SPECIFICATION.md` and `FINAL_ERD.md` (plus affected
   companion docs) and add an entry to `docs/DATABASE_CHANGELOG.md`.
2. Get approval for any breaking or non-additive change, especially before M8 billing tables
   (**PENDING DECISION DB-01**).
3. Implement a Django migration with explicit names and reverse operations; never run ad-hoc DDL in
   SQL Developer against shared environments.
4. Run `sqlmigrate` (or inspect generated SQL) to confirm DDL matches Oracle types and names.
5. Apply to local schema, run verification queries and the full test suite, then commit the migration
   and docs together.

### 8.2 Oracle Autonomous Database (production)

- Provision a dedicated application schema/user (not `ADMIN`); grant only the privileges required for
  migrations during deploy and consider a runtime user without DDL privileges after migrations (future
  hardening, not a v1 schema change).
- Connect with TLS and the Autonomous Database wallet/TNS alias; store wallet files and credentials
  outside the repository/container image and mount them via secret management.
- Keep `AL32UTF8`/Unicode settings; set the application and database session strategy so timestamps are
  unambiguous (UTC in app; `TIMESTAMP WITH TIME ZONE` in DB).
- Use managed backup/PITR, Data Guard/standby, patching and monitoring available in Autonomous Database.
- Enable auditing/alerting at the platform level in addition to the planned `audit_logs` table; database
  audit should not be confused with the tenant audit trail.
- Configure network access controls/private endpoints and least-privilege database users.
- Run migrations as a controlled deployment step with a backup/PITR marker; do not auto-run destructive
  DDL at application startup.
- Before production, review Free-edition limitations no longer apply and size tablespaces/IO, connection
  pools and statement timeouts for expected tenant load.

### 8.3 Backup, restore and data hygiene

- Local: use a consistent export/Data Pump backup or snapshot if the data matters; never test destructive
  purge flows on the only copy.
- Never copy production personal data into local or test schemas. Seed synthetic data via tests/factories.
- No passwords, wallet files, dump files or `.env` files in git. Check `.gitignore` before adding any
  local Oracle files or logs.

---

## 9. Quick troubleshooting

| Symptom | Likely cause / fix |
| --- | --- |
| `ORA-12514: TNS:listener does not currently know of service requested` | PDB not open or wrong service name. Check `SHOW PDBS`, open `FREEPDB1`, use `localhost:1521/FREEPDB1` |
| `ORA-01017: invalid credential` | Wrong user/password; confirm `BIZMIND_USER` and environment secret; never print secret values in logs |
| `ORA-01950: no privileges on tablespace` | Missing quota; run `ALTER USER BIZMIND_USER QUOTA UNLIMITED ON BIZMIND_DATA;` as DBA |
| `ORA-01031: insufficient privileges` during migration | Missing one of the grants in §4; check the failing statement and grant the minimum required privilege after review |
| Django reports an index/constraint name mismatch | Auto-generated or truncated names; set explicit names per spec and check `user_constraints`/`user_indexes` |
| Composite FK migration fails with `ORA-02270` / no matching unique key | Parent composite unique key not created yet or wrong column order; create `uq_*` first and match `(id, business_id)` order exactly |
| `ORA-00932` / JSON check error | Column created as `VARCHAR2`/incorrect check syntax; use `CLOB` and `CHECK (col IS JSON)` after column creation |
| Unicode/Bangla garbled | Database not `AL32UTF8` or client encoding issue; fix at database/session level, do not store escaped text as a workaround |
| Timestamps shift by hours | Business-local date/timestamps mishandled; use `zoneinfo` on `businesses.timezone` for business dates and keep DB values as `TIMESTAMP WITH TIME ZONE` |
