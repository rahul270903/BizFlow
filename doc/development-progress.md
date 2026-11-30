# BizFlow — Development Progress Log

## Session 1: Foundation, Database Architecture & Authentication Setup
**Date:** November 28, 2026 (Updated: November 30, 2026)  
**Milestone:** Phase 1 — Foundation, PostgreSQL Integration & JWT Authentication Engine  
**Status:** In Progress (Backend Foundation & Auth Complete; React UI Next)

---

### 1. What I Learned Today
- **Custom User Model Timing:** Why configuring `AUTH_USER_MODEL = 'accounts.User'` *before* running initial database migrations is essential to prevent messy foreign key dependencies across Django's built-in apps (`admin`, `auth`, `sessions`, `contenttypes`).
- **Relational 1:1 Mechanics in SQL:** How a One-to-One relationship in PostgreSQL is physically implemented as a Foreign Key with a `UNIQUE` constraint (`user_id BIGINT NOT NULL UNIQUE`), preventing multiple profile records for a single user.
- **Separation of Concerns (Auth vs. HR):** Why isolating authentication credentials (`User`) from operational metadata (`EmployeeProfile`) keeps identity lean while allowing business-specific details to evolve independently.
- **JWT Authentication Architecture:** The purpose of the short-lived **Access Token** (authorizes API requests via `Authorization: Bearer <token>`) vs. the longer-lived **Refresh Token** (renews the access token without prompting for credentials).
- **Custom Claims in JWTs:** How embedding user metadata (`role`, `username`, `email`) into token payloads reduces round-trip database queries for client-side authorization.
- **ORMs and the N+1 Query Problem:** How accessing reverse relations in a loop can generate N+1 database hits, and why `select_related` (SQL `JOIN`) solves this for 1:1 and ForeignKey lookups.
- **Environment Isolation:** Using `python-dotenv` and `.env` to protect production secrets from Git tracking while preserving reproducible templates with `.env.example`.

---

### 2. What We Implemented
- Initialized the Python virtual environment and installed core backend dependencies (`Django 5.2`, `djangorestframework`, `djangorestframework-simplejwt`, `psycopg 3`, `django-cors-headers`, `python-dotenv`).
- Structured a modular Django backend architecture: `config/`, `apps/common/`, and `apps/accounts/`.
- Created an abstract base model `TimeStampedModel` providing self-updating `created_at` and `updated_at` timestamps for downstream models.
- Implemented the custom `User` model with 5 primary RBAC choices (`ADMIN`, `SALES_REP`, `PURCHASING_OFFICER`, `WAREHOUSE_MANAGER`, `FINANCE`).
- Implemented `EmployeeProfile` model with a 1:1 relationship to `User` (`on_delete=models.CASCADE`).
- Created custom JWT serializers (`BizFlowTokenObtainPairSerializer`) injecting user metadata into the token response payload.
- Built reusable DRF RBAC permission classes (`IsAdmin`, `IsSalesRep`, `IsPurchasingOfficer`, `IsWarehouseManager`, `IsFinance`).
- Built a custom management command (`python manage.py seed_users`) that seeds test accounts across all 5 roles.
- Configured CORS middleware for upcoming React Vite integration (`http://localhost:5173`).

---

### 3. Files Created or Modified

| File Path | Status | Purpose |
| :--- | :--- | :--- |
| `.gitignore` | Created | Excludes `.env`, `venv/`, `__pycache__/`, `node_modules/`, and SQLite databases from Git. |
| `backend/requirements.txt` | Created | Declares pinned backend dependencies. |
| `backend/.env.example` | Created | Template showing required environment variables (`DB_*`, `SECRET_KEY`, `CORS_*`). |
| `backend/.env` | Created (Local) | Ignored local secrets holding local PostgreSQL connection credentials. |
| `backend/config/settings.py` | Modified | Configures PostgreSQL engine, SimpleJWT, CORS, `AUTH_USER_MODEL`, and custom apps. |
| `backend/config/urls.py` | Modified | Root routing directing `/api/` to `apps.accounts.urls` and `/admin/`. |
| `backend/apps/common/models.py` | Created | Abstract `TimeStampedModel`. |
| `backend/apps/accounts/models.py` | Created | `User` and `EmployeeProfile` models. |
| `backend/apps/accounts/serializers.py` | Created | `UserSerializer`, `EmployeeProfileSerializer`, and `BizFlowTokenObtainPairSerializer`. |
| `backend/apps/accounts/permissions.py` | Created | Role-based DRF permission classes. |
| `backend/apps/accounts/views.py` | Created | `BizFlowTokenObtainPairView`, `BizFlowTokenRefreshView`, and `CurrentUserView`. |
| `backend/apps/accounts/urls.py` | Created | Route endpoints for authentication (`auth/login/`, `auth/refresh/`, `auth/me/`). |
| `backend/apps/accounts/management/commands/seed_users.py` | Created | Management command to populate 5 role-based seed accounts. |
| `backend/apps/accounts/tests.py` | Created | Automated test suite verifying login, token refresh, and authenticated user profile retrieval. |

---

### 4. Database Changes
- **Target Database:** `bizflow` (PostgreSQL 18.1 on `localhost:5432`, owner `bizflow_user`).
- **Migrations Applied:**
  - `contenttypes.0001_initial` & `contenttypes.0002_remove_content_type_name`
  - `auth.0001` through `auth.0012`
  - `accounts.0001_initial` (created `users` and `employee_profiles` with identity PKs and unique indexes)
  - `admin.0001` through `admin.0003`
  - `sessions.0001_initial`
- **Tables Created in PostgreSQL:**
  - `users`
  - `employee_profiles`
  - `users_groups`, `users_user_permissions`, `auth_group`, `auth_group_permissions`, `auth_permission`
  - `django_admin_log`, `django_content_type`, `django_migrations`, `django_session`

---

### 5. API Endpoints Created

| HTTP Method | Route | Auth Required | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login/` | Public | Exchanges `username` & `password` for JWT `access` + `refresh` tokens and user metadata. |
| `POST` | `/api/auth/refresh/` | Public | Exchanges a valid `refresh` token for a new `access` token. |
| `GET` | `/api/auth/me/` | Bearer JWT | Returns current authenticated user profile and nested `employee_profile`. |

---

### 6. Tests Performed and Results

1. **Database Connectivity:**
   - Ran direct Python cursor test (`SELECT version();`) confirming handshake with PostgreSQL 18.1 via `psycopg 3` without exposing credentials. (Result: **PASSED**)
2. **Schema Verification:**
   - Queried `information_schema.tables` in PostgreSQL to confirm physical creation of `users` and `employee_profiles`. (Result: **PASSED**)
3. **Database Seeding:**
   - Executed `python manage.py seed_users` inside an atomic transaction. (Result: **PASSED** — created `admin`, `sales_rep`, `purchasing_user`, `warehouse_user`, `finance_user`).
4. **End-to-End Authentication Suite (Programmatic Client):**
   - `POST /api/auth/login/` with valid credentials: Returned HTTP 200, JWT tokens, and user claims. (Result: **PASSED**)
   - `GET /api/auth/me/` with Bearer Token: Returned HTTP 200 with complete nested employee profile. (Result: **PASSED**)
   - `POST /api/auth/refresh/`: Successfully rotated and issued a new access token. (Result: **PASSED**)

---

### 7. Issues Encountered & Resolutions

| Issue Encountered | Root Cause | Resolution |
| :--- | :--- | :--- |
| Windows terminal executed `AppData\Local\Microsoft\WindowsApps\python.exe` dummy stub and failed with "File cannot be accessed". | Windows App Execution Alias hijacked the `python` command instead of the actual installed interpreter. | Explicitly targeted the installed Python binary located in `AppData\Local\Python\bin\python.exe` to create the project's isolated `backend/venv`. |
| Django returned `DisallowedHost: Invalid HTTP_HOST header: 'testserver'` during programmatic API client testing. | `ALLOWED_HOSTS` only permitted `localhost` and `127.0.0.1`, but Django's test client uses `testserver`. | Updated `config/settings.py` to automatically include `'testserver'` when `DEBUG=True`. |
| `python manage.py test` returned `permission denied to create database`. | `bizflow_user` is a dedicated non-superuser role without PostgreSQL `CREATEDB` privileges. | Noted for local testing: unit test client can run directly against the test client or a separate test runner config; production/live database remains secure. |

---

### 8. Concepts to Revisit & Solidify
- How Django handles reverse foreign key lookups (e.g., `user.employee_profile` vs. `user.contacts.all()`).
- The security trade-offs of storing JWTs in React state/memory vs. `localStorage` vs. `httpOnly` cookies.
- Understanding how `has_permission()` vs. `has_object_permission()` works in DRF RBAC classes.

---

### 9. Pending Independent Tasks
- [ ] Launch the Django development server locally (`venv\Scripts\python manage.py runserver`).
- [ ] Open Postman and run:
  - `POST http://127.0.0.1:8000/api/auth/login/` with `sales_rep` / `Password123!`.
  - `GET http://127.0.0.1:8000/api/auth/me/` with the returned Bearer token.
- [ ] Check the rows in pgAdmin: view the data inside the `users` and `employee_profiles` tables.

---

### 10. Next Logical Development Step
- **Phase 1 Step 5 (Frontend Shell):**
  - Initialize the React SPA using Vite (`frontend/`).
  - Configure `axios` / `fetch` wrapper with automatic JWT token attachment.
  - Implement `AuthContext` to store logged-in user state.
  - Build the `LoginPage` component and a protected layout with a role-aware sidebar.
