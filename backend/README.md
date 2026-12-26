# Django backend: local development

The Django backend serves the live lead workflow and Django Admin. The frontend is not yet fully integrated: non-lead CRM modules remain mock/localStorage-backed until their Step 3 milestone.

## Requirements and startup

Use the Python version supported by `requirements.txt` (currently Django `>=5.2,<5.3`). The original reported run used Django 6.0.2, which does not match that dependency range; use a clean virtual environment and install the pinned project requirements rather than assuming that runtime.

From this directory, in PowerShell:

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py createsuperuser
.\.venv\Scripts\python.exe manage.py runserver
```

If the virtual environment already exists, synchronize its dependencies before running Django, especially after updating `requirements.txt`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Use `.\.venv\Scripts\python.exe manage.py ...` consistently so commands use the interpreter whose packages you installed.

The local default database is SQLite at `backend/db.sqlite3`. PostgreSQL settings are available through environment variables, but PostgreSQL deployment setup is not part of this milestone. Set `DJANGO_SECRET_KEY` for a stable local key if desired; the development settings generate a temporary key when it is absent. These settings are not production-ready.

Check `http://127.0.0.1:8000/admin/`; `/` redirects to Django Admin. The initial superuser can create an organization. Saving the organization seeds its default lead sources and pipeline stages. In Django Admin's Users section, create a user with a unique email and set the one-to-one Consultant inline with its organization, role, name, and active status. Django's user creation form hashes the password. Admin users with an active CRM Admin profile receive staff access; managers and executives use the React app, not Django Admin.

Create and manage leads through the CRM Leads section. Admin and managers can work organization leads; executives are limited to leads assigned to them. Assignment choices are active, linked Sales Executives from the same organization. Admin lead saves and the available bulk actions call the shared workflow services so that changes produce activity history.

## Connect the React app

In the project root, copy `.env.example` to `.env.local` and set:

```text
VITE_API_BASE_URL=http://localhost:8000
```

Then run `npm install` once and `npm run dev`. Create users through Django Admin and sign in to the frontend with their email and password. The refresh token is held in an HttpOnly cookie; access tokens remain in memory. Do not use legacy mock/demo credentials. If the API URL is missing or the server request fails, the lead workflow reports an error rather than showing mock leads.

API endpoints are under `/api/v1/`. JWT login, refresh, logout, CSRF, and current-user endpoints are under `/api/v1/auth/`; lead list/detail/create/update and lead actions are under `/api/v1/leads/`. The organization-scoped lead options endpoint is `/api/v1/leads/options/`.

## Validation

```powershell
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test
```

Run these commands from `backend/`. No command here migrates or modifies a production database. Review and approve any future production migration separately.

## Milestone boundaries

Step 2 implements authentication, role/organization enforcement for leads, Django Admin user/lead management, and the React lead workflow. Packages, quotations, bookings, payments, tasks, inbox, campaigns, team, dashboard/reports, and CRM settings are still pending Step 3. Meta integrations are not configured and have no live provider calls. Production hardening, PostgreSQL deployment, rate limiting, Gunicorn, HTTPS, and deployment documentation remain Step 5.
