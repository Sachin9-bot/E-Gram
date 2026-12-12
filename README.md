# E Gram — Krishnagiri Digital Panchayat (KDP)

> **Disclaimer:** This is an independent software demonstration prototype and is **not** an officially approved government portal. It does not claim government endorsement, official API access, or funding sanction, and is designed to complement—not replace—authoritative systems such as TNRD and eGramSwaraj.

## Overview

**E Gram** is a Panchayat Information and Rural Development Monitoring Platform built as a reusable modular monolith (`State -> District -> Development Block -> Village Panchayat`), initially configured for **Krishnagiri District, Tamil Nadu, India**.

### Implemented Modules
- **Citizen Portal & Mobile PWA:** District overview, Block directory, Village Panchayat directory/search, Panchayat profile (with optional OpenStreetMap view when coordinates exist), Public Facilities, Development Works, Announcements & Grama Sabha notices, Government Scheme references, About & Data Governance policy, English/Tamil Unicode switch, and Workbox offline caching.
- **Panchayat Administration Portal:** Jurisdiction-scoped draft creation/editing for Panchayat profiles, facilities, works, and announcements with mandatory `DataSource` provenance, private attachment upload (extension, 5 MB limit, and magic-byte MIME validation), submission for review, and version history.
- **Block Administration Portal:** Assigned block overview, Panchayat record coverage table, interactive verification review queue (`Claim`, `Approve`, `Request Correction`, `Reject` with mandatory reasons), and jurisdiction-scoped audit log.
- **District Administration Dashboard:** DB-computed directory coverage, block-wise completeness table & factual coverage chart (zero Panchayat ranking), pending review counts, configurable stale-record monitor, and CSV/printable report export with prototype disclaimers.
- **Platform Super Admin Console:** User, role, and jurisdiction management (without automatic approval authority over government facts), DataSource register, validated CSV bulk import with dry-run report, immutable audit log viewer, and `AppConfig` management.

## Architecture & Tech Stack

- **Backend:** Python 3.10+, Django 5.1, Django REST Framework, `drf-spectacular` (OpenAPI/Swagger), `django-filter`, `django-cors-headers`, `argon2-cffi`, `puremagic`, PostgreSQL 17.
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form + Zod, Lucide React, Recharts, i18next (English & Tamil), Leaflet (OpenStreetMap), `vite-plugin-pwa`.

## Local Development Setup

### 1. PostgreSQL Database
Ensure PostgreSQL 17 is running locally on `127.0.0.1:5432` and create the database (e.g., `e_gram` or `egram_db` in pgAdmin 4).

### 2. Backend Setup (`backend/`)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
copy .env.example .env   # Configure DB_NAME, DB_USER, DB_PASSWORD, and DJANGO_SECRET_KEY
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000
```

- Health Check: `http://127.0.0.1:8000/api/v1/health/`
- OpenAPI / Swagger UI: `http://127.0.0.1:8000/api/docs/`

#### Demo Accounts (`seed_demo`)
The `seed_demo` command creates clearly labelled `DEMO` records (10 working blocks, 12 sample Panchayats, sample facility/work/notice/scheme) and 4 jurisdiction-scoped accounts (password configured via `DEMO_USER_PASSWORD` or the local development default in `seed_demo.py`):
- `demo_panchayat` — Panchayat Operator (scoped to `DEMO-VP-001`)
- `demo_block` — Block Reviewer (scoped to `DEMO-BLK-01`)
- `demo_district` — District Reviewer (scoped to Krishnagiri)
- `demo_superadmin` — Platform Super Admin (no record approval rights)

### 3. Frontend Setup (`frontend/`)

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

- Frontend URL: `http://127.0.0.1:5173`

## CSV Bulk Import Templates

Templates are located in `backend/sample_data/`:
- [panchayats_import_template.csv](backend/sample_data/panchayats_import_template.csv): `block_lgd_code, lgd_code, name_en, name_ta, source_url_or_ref`
- [facilities_import_template.csv](backend/sample_data/facilities_import_template.csv): `panchayat_lgd_code, category_slug, name_en, name_ta, operational_status, location_text, source_url_or_ref`

All imported records require an existing `DataSource` and are saved strictly as `draft` (`INTERNAL` or `DEMO`) until reviewed.

## Testing & Verification Commands

```powershell
# Backend tests, linter, system check, and OpenAPI schema validation
cd backend
.\.venv\Scripts\pytest.exe
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py spectacular --validate --fail-on-warn --file NUL

# Frontend lint, unit/component tests, typecheck & production PWA build
cd frontend
npm run lint
npm test
npm run build
```

## Limitations & Production Readiness Requirements

- **Prototype Scope:** Built exclusively for local development and demonstration (no Docker, Redis, Celery, or cloud deployment configurations).
- **Data Verification:** The planning assumptions (10 blocks, 333 Village Panchayats) and sample `DEMO` records must be verified against official TNRD / eGramSwaraj / District Administration sources before production use.
- **Production Security Requirements:** Any transition to production requires formal security assessment (VAPT), government-approved hosting with TLS/HTTPS (`SECURE_SSL_REDIRECT=True`, `SESSION_COOKIE_SECURE=True`, `CSRF_COOKIE_SECURE=True`, HSTS), automated encrypted backups with restore testing, centralized monitoring, and formal data-governance authorization.
