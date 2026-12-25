# BizMind AI Backend Foundation

Phase 1 foundation only. No domain models, authentication endpoints, migrations or business APIs exist yet.

## Runtime

- Python 3.12
- Django 5.2.11
- Django REST Framework 3.16.1
- python-oracledb 3.4.1
- Oracle Database 26ai Free locally

Use the isolated environment under `backend/.venv`; do not use the global Python installation.

## Setup

```powershell
py -3.12 -m venv backend/.venv
backend\.venv\Scripts\Activate.ps1
python -m pip install -r backend\requirements\base.txt
Copy-Item backend\.env.example backend\.env
```

Set the Oracle values in `.env` using the BizMind-owned schema only. The project does not fall back to SQLite. Thin mode is configured initially and does not require Instant Client libraries.

## Run

```powershell
cd backend
$env:DJANGO_SETTINGS_MODULE = "config.settings.development"
python manage.py check
python manage.py runserver
```

Health endpoint: `GET /api/v1/health/`. It always reports application status separately from database status and never exposes credentials or Oracle error text. A missing/unavailable Oracle service results in a `degraded` response; it does not crash startup.

## Tests

```powershell
python manage.py test tests
```

No migrations or Oracle integration tests are included in Phase 1. The initial compatibility audit observed no registered listener services; the subsequent read-only progress audit observed `freepdb1` with instance status `READY`. Listener readiness does not establish a successful BizMind database connection. Credentialed connectivity to the BizMind schema remains unverified.
