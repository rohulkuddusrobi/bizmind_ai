# BizMind AI — Django 5.2 + Oracle 26ai Compatibility Report

Status: Phase 1 environment verification recorded; no backend model, migration or Oracle object was created.

## 1. Executive summary

**Initial audit classification: READY WITH DOCUMENTED LIMITATIONS.**

**Current Phase 1 environment status: VERIFIED for the isolated Python environment; Oracle application connectivity remains NOT VERIFIED.**

Django 5.2 officially supports Oracle Database Server 19c and higher and requires `oracledb` 2.3.0–4.0.2 according to the Django 5.2 database documentation. Oracle 26ai therefore falls inside Django’s documented version range, but Django does not explicitly name “Oracle Database 26ai” as a separately tested target in the cited documentation. Compatibility with this project must be confirmed by an Oracle 26ai integration test after the approved Python 3.12 environment receives the pinned driver.

The main implementation limitation is Django’s composite-primary-key support. Django 5.2 provides `CompositePrimaryKey`, but relationships involving composite-primary-key models are limited: ordinary `ForeignKey` cannot reference them, migrations cannot change an existing table into or out of a composite primary key, and several ORM/form/serializer patterns require explicit handling. The proposed schema remains possible, but `document_sequences` and `notification_receipts` need an ORM design review before model creation.

Composite tenant-safe foreign keys are not native ordinary Django relationships. They require explicit scalar columns, carefully controlled model state, reversible Oracle SQL constraints and service-level validation. This is acceptable, but it is a mandatory migration and testing gate.

## 2. Official compatibility evidence

| Evidence | Status | Finding |
|---|---|---|
| [Django 5.2 database documentation](https://docs.djangoproject.com/en/5.2/ref/databases/) | VERIFIED | Django supports Oracle Database Server 19c and higher and requires `oracledb` 2.3.0–4.0.2. It documents Oracle migration privileges and Django 5.2 Oracle connection pooling. |
| [Django 5.2 installation documentation](https://docs.djangoproject.com/en/5.2/topics/install/) | VERIFIED | Oracle is an officially supported Django database backend and `oracledb` is the required driver. |
| [Django 5.2 composite primary key documentation](https://docs.djangoproject.com/en/5.2/topics/composite-primary-key/) | VERIFIED | `CompositePrimaryKey` exists, but relationships to composite-primary-key models are not supported by ordinary `ForeignKey`; migration changes to an existing primary key are unsupported. |
| [Django 5.2 installation FAQ](https://docs.djangoproject.com/en/5.2/faq/install/) | VERIFIED | Django 5.2 supports Python 3.10–3.14, with micro-version caveats. Python 3.12 is valid. |
| [Oracle Autonomous Database Python preparation](https://docs.oracle.com/en-us/iaas/autonomous-database-serverless/doc/connecting-python-prepare.html) | VERIFIED | python-oracledb supports Thin mode by default; Thick mode requires Oracle Client libraries and `oracledb.init_oracle_client()`. |
| [python-oracledb Thin mode](https://python-oracledb.readthedocs.io/en/latest/user_guide/appendix_a.html) | VERIFIED | Thin mode does not require Oracle Client libraries for supported features. |
| [python-oracledb Thick mode](https://python-oracledb.readthedocs.io/en/latest/user_guide/initialization.html) | VERIFIED | Thick mode requires Oracle Client/Instant Client initialization and matching client libraries. |
| Oracle AI Database Free 26 installation documentation | PARTIALLY VERIFIED | Oracle’s documentation identifies the 26 Free product and Python connectivity, but it does not constitute a Django 5.2 compatibility certification. |

The Django page states the required `oracledb` range as 2.3.0 through 4.0.2. The current isolated environment uses Django 5.2.11 and python-oracledb 3.4.1.

## 3. Django 5.2 + Oracle 26ai findings

### Oracle server support

**Status: PARTIALLY VERIFIED.** Django officially supports Oracle 19c and later. Oracle 26ai is newer than 19c, so support is a documented version-range inference, not an explicit Django 5.2 + Oracle 26ai certification.

Required validation before Phase 1:

- Run Django’s Oracle backend smoke tests against the local 26ai Free service.
- Run `migrate`, rollback and schema inspection using the project’s application schema.
- Verify all required Oracle privileges without using another project’s credentials.

### Driver and Python

**Status: VERIFIED for Phase 1.** The isolated `backend/.venv` uses Python 3.12.10, Django 5.2.11, Django REST Framework 3.16.1 and python-oracledb 3.4.1. The global Django 6.0.7 installation was not used.

The default `python` command points to Python 3.14.2 and was not used for validation. Python 3.12 is the correct project interpreter according to the project requirement and must be used explicitly.

### Thin versus Thick mode

**Status: VERIFIED for configuration.** The backend is configured for python-oracledb Thin mode. Thin mode is the recommended initial local mode because it does not require Oracle Client libraries for supported features. This verifies configuration only, not a successful database connection.

The machine does contain Oracle 26ai client libraries under `E:\app\USER\product\26ai\dbhomeFree\bin`, including `oci.dll`. Their presence does not prove that the Python driver is installed or initialized correctly.

## 4. Composite primary key findings

### `document_sequences`

The proposed key is `(business_id, doc_type)`.

**Status: PARTIALLY VERIFIED.** Django 5.2 has `CompositePrimaryKey`, but the official documentation states:

- Existing tables cannot be migrated to or from a composite primary key through normal Django migration operations.
- Fields cannot be added to or removed from the composite primary key using normal migration operations.
- Ordinary `ForeignKey` relationships cannot reference a model with a composite primary key.
- Some database functions accept only one expression and cannot use `pk` as a composite expression.
- Forms do not expose a normal single `pk` field.

For this table, the lowest-risk option is to keep the composite database primary key and expose an explicit repository/service operation for sequence allocation. The model must not be treated as a normal URL-addressable single-ID resource.

### `notification_receipts`

The proposed key is `(notification_id, business_id, user_id)`.

**Status: PARTIALLY VERIFIED.** The same Django limitations apply. In addition, this table has multiple tenant relationships and is likely to be used through filtered querysets rather than generic object-detail endpoints.

Recommended approach:

1. Validate whether Django 5.2’s `CompositePrimaryKey` works with the selected Oracle backend for table creation and model querying.
2. Avoid `ForeignKey` from another model to either composite-primary-key model.
3. Use explicit queryset filters and service methods for lookup/update.
4. Use custom migration SQL plus `SeparateDatabaseAndState` if Django migration state cannot safely represent the exact Oracle primary key.
5. Do not introduce surrogate IDs without owner approval.

DRF serializer behavior is **NOT VERIFIED** by official Django documentation. DRF detail lookup, serializer uniqueness validation and generic viewsets must be tested explicitly; custom serializers and explicit composite lookup actions should be expected.

## 5. Composite foreign key implementation strategy

### Finding

**Status: VERIFIED limitation / PARTIALLY VERIFIED implementation.** Ordinary Django `ForeignKey` represents one target column and cannot express tenant-safe pairs such as:

```text
(category_id, business_id) → categories(id, business_id)
```

Setting `db_constraint=False` suppresses Django’s generated single-column database constraint, but it does not create the required composite constraint and does not provide runtime validation.

### Recommended pattern

1. Model both scalar columns explicitly: `category_id` and `business_id`.
2. Do not declare a normal constrained `ForeignKey` that would create an unsafe single-column FK.
3. Create a parent unique constraint on `(id, business_id)`.
4. Add the exact composite FK with reversible `RunSQL`:

```sql
ALTER TABLE products ADD CONSTRAINT fk_products_category_business
  FOREIGN KEY (category_id, business_id)
  REFERENCES categories (id, business_id);
```

5. Supply reverse SQL that drops exactly that named constraint.
6. In every write service, validate the referenced object with the same tenant context before saving.
7. Filter all reads by authenticated tenant, not merely by object ID.
8. Add cross-tenant negative tests for create, update, bulk import and direct object lookup.

`ForeignObject` may express multi-column ORM joins, but it is an internal API and does not create database constraints or indexes. It should not be treated as the integrity mechanism. Use it only after a focused ORM test proves it is useful for read ergonomics.

### Constraint behavior

Oracle will enforce the composite FK on insert/update and will enforce its configured delete action. Django’s model `on_delete` metadata cannot alone represent the custom database FK; application services must explicitly implement the same behavior. Constraint introspection should be verified after migration because custom SQL constraints may not be represented identically by Django’s introspector.

## 6. Oracle data type mapping

| Logical field | Proposed Oracle type | Proposed Django field | Status and notes |
|---|---|---|---|
| UUID | `VARCHAR2(36 CHAR)` containing lower-case UUID v4 text | `CharField(max_length=36, db_collation=...)` or a project custom field; generate with Python `uuid4()` | **PARTIALLY VERIFIED.** Django’s Oracle `UUIDField` storage representation must be inspected against the exact required 36-character schema. Do not assume it produces `VARCHAR2(36)`. Add format validation and an exact migration check. |
| Timestamp with timezone | `TIMESTAMP WITH TIME ZONE` | `DateTimeField` with `USE_TZ=True`, subject to generated-type inspection | **PARTIALLY VERIFIED.** The project requires timezone-aware Oracle columns. Confirm Django’s generated Oracle type and round-trip `tzinfo`; use custom SQL/type handling if it emits a plain timestamp. API serializes UTC with `Z`. |
| JSON document | `CLOB` plus `CHECK (column IS JSON)` | Controlled `TextField`/custom field with explicit JSON serialization | **VERIFIED limitation.** Do not assume `JSONField` creates the required CLOB and named `IS JSON` check. Use reversible SQL and test Unicode, arrays, objects, nulls and malformed payload rejection. |
| Money | `NUMBER(12,2)` | `DecimalField(max_digits=12, decimal_places=2)` | **PARTIALLY VERIFIED.** Use `Decimal`, never float. Verify generated precision/scale and Oracle rounding. API uses fixed two-decimal strings. |
| Quantity | `NUMBER(12,0)` in current design | `DecimalField(max_digits=12, decimal_places=0)` | **PARTIALLY VERIFIED / REQUIRES OWNER DECISION for fractional goods.** This supports integer quantities only. Grocery/loose-goods requirements may require a scale such as `NUMBER(12,3)`; changing this affects types, validation and calculations. |
| Boolean | `NUMBER(1)` plus `CHECK (column IN (0,1))` | `BooleanField` | **PARTIALLY VERIFIED.** Django commonly maps Oracle booleans to numeric representation, but exact named checks and generated SQL must be inspected. Add explicit constraints where the schema requires them. |

### Nullability and serialization

Nullability must be declared consistently in Django and Oracle. Database defaults do not replace API validation. Money and quantity values cross the API as decimal strings where the TypeScript contract requires them. Timestamps are UTC on transport, while business calendar dates remain local `DATE` values and must not undergo timezone conversion.

## 7. Migration strategy

### Standard Django migrations

Use standard operations for ordinary tables, columns, nullable fields, simple constraints and normal indexes. Set `AUTH_USER_MODEL` before the first migration. Pin `db_table`, `db_column` and explicit object names.

### Reversible custom SQL

Use reviewed `RunSQL(sql, reverse_sql)` or `SeparateDatabaseAndState` for:

- Composite primary keys where generated migration state is insufficient.
- Composite foreign keys.
- Function-based unique indexes such as `LOWER(email)` and `UPPER(sku)`.
- Exact `CLOB IS JSON` checks.
- Oracle views.
- `updated_at` triggers.
- Explicit `TIMESTAMP WITH TIME ZONE` or other type corrections.

Every custom operation must have a tested reverse path. `RunSQL` without reverse SQL is not acceptable for the authoritative schema.

### Function-based indexes

**Status: PARTIALLY VERIFIED.** Oracle supports them, but exact Django expression-index generation and identifier naming must be tested. Prefer explicit named SQL when the required expression, name or conditional semantics must match the table specification exactly.

### Views and triggers

**Status: VERIFIED as Oracle SQL capability; PARTIALLY VERIFIED as Django migration integration.** Create them through reversible custom SQL. Represent read-only views outside normal managed-table writes. Test trigger effects after insert/update and ensure application `updated_at` behavior does not conflict with database-generated values.

### Rollback and inspection

Before Phase 1 acceptance:

1. Apply all migrations to a disposable Oracle 26ai schema.
2. Inspect `USER_TABLES`, `USER_TAB_COLUMNS`, `USER_CONSTRAINTS`, `USER_CONS_COLUMNS`, `USER_INDEXES`, `USER_IND_EXPRESSIONS`, `USER_TRIGGERS` and `USER_VIEWS`.
3. Compare inspected objects against the table specification and migration state.
4. Roll back each custom migration in a disposable schema.
5. Reapply from zero and verify deterministic results.

## 8. Local environment inspection

Read-only inspection performed on 2026-12-26:

| Item | Result | Status |
|---|---|---|
| Default `python` | Python 3.14.2 at `C:\msys64\mingw64\bin\python.exe` | NOT USED; do not use accidentally |
| Backend virtual environment | `backend/.venv` | VERIFIED |
| Python under `backend/.venv` | Python 3.12.10 | VERIFIED |
| Django under `backend/.venv` | Django 5.2.11 | VERIFIED |
| Django REST Framework under `backend/.venv` | 3.16.1 | VERIFIED |
| python-oracledb under `backend/.venv` | 3.4.1 | VERIFIED |
| Python 3.12 launcher | Python 3.12.10 available globally | VERIFIED; not the project runtime by itself |
| Oracle command-line tools | `sqlplus`, `tnsping`, `lsnrctl` found under Oracle 26ai Free installation | VERIFIED available |
| Oracle client DLL | `oci.dll` found under the 26ai database home | VERIFIED available; does not prove Python Thick mode configuration |
| Listener | Listener reports `freepdb1` service with instance status `READY` | VERIFIED listener readiness |
| Oracle connection | No credentialed BizMind connection established | NOT VERIFIED; no connection was attempted during this documentation reconciliation |
| Existing database/schema changes | None performed | VERIFIED |

The initial audit findings above are historical. Current Phase 1 verification confirms the isolated `backend/.venv` versions listed above. Oracle listener readiness does not prove that `BIZMIND_USER` exists, that its credentials are valid, or that the application can connect to `FREEPDB1`.

## 9. Known limitations

- Official Django documentation supports Oracle 19c+, but does not separately certify Oracle 26ai for Django 5.2.
- `CompositePrimaryKey` exists but does not remove ORM relationship limitations.
- DRF behavior with composite primary-key models is not established by Django’s official documentation and requires project tests.
- Django does not natively model tenant-safe composite foreign keys as ordinary `ForeignKey` fields.
- `db_constraint=False` prevents an unsafe generated constraint but provides no integrity by itself.
- Exact Oracle storage for `UUIDField`, timezone-aware timestamps, JSON fields and booleans requires schema inspection.
- Custom views, triggers, function indexes and composite constraints require reversible custom migrations.
- The listener currently advertises `freepdb1` as READY, but the BizMind database connection remains unverified.
- Current quantity precision is integer-only and may conflict with loose-goods grocery requirements.

## 10. Required future tests

### Environment and driver

- Python 3.12 + pinned Django 5.2 patch release import test.
- `oracledb` Thin mode connection test to Oracle 26ai.
- Optional Thick mode test only if approved; verify `init_oracle_client()` and client/server compatibility.
- Django `migrate` and `showmigrations` smoke tests.

### Schema

- Exact column type and nullability inspection.
- Composite PK creation, lookup and update tests.
- Composite FK creation, rejection of cross-tenant references and delete behavior.
- Function-index uniqueness tests for case variants.
- CLOB JSON valid/invalid/Unicode tests.
- Timestamp timezone round-trip tests.
- Decimal precision, scale and rounding tests.
- Trigger/view creation and rollback tests.

### Transactions and API

- Concurrent document sequence allocation.
- Concurrent stock/sale/refund operations.
- Refresh-token row locking and reuse detection.
- DRF serializer/detail lookup behavior for composite keys.
- Migration rollback and clean reapply from an empty schema.

## 11. Final recommendation

**Backend foundation readiness: READY WITH DOCUMENTED LIMITATIONS.**

Phase 1 must not create models or migrations until all of the following are satisfied:

1. Select and pin a Django 5.2 LTS patch release and a `python-oracledb` version within Django’s documented range.
2. Use Python 3.12 explicitly; do not use the default Python 3.14 command.
3. Restore/register the intended Oracle 26ai service and confirm a safe project-owned connection configuration.
4. Run an Oracle 26ai compatibility smoke test with the selected driver in Thin mode.
5. Decide the Django model strategy for `document_sequences` and `notification_receipts` composite primary keys.
6. Approve the custom migration pattern for composite foreign keys, function indexes, CLOB JSON checks, views and triggers.
7. Resolve whether quantity precision remains integer-only.
8. Add schema-inspection, rollback and cross-tenant negative tests to the Phase 1 acceptance criteria.

No implementation code should be created until these gates are approved by the project owner.

