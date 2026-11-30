# BizFlow — Development Progress Log

## Session 1: Foundation, Database Architecture & Authentication Setup
**Date:** November 28, 2026 – November 30, 2026  
**Milestone:** Phase 1 — Foundation, PostgreSQL Integration, JWT Auth Engine & React Frontend Shell  
**Status:** **PHASE 1 COMPLETE** (Verified End-to-End)

---

### 1. What I Learned
- **Custom User Model Timing:** Why configuring `AUTH_USER_MODEL = 'accounts.User'` *before* running initial database migrations prevents foreign key conflicts across Django's built-in apps (`admin`, `auth`, `sessions`, `contenttypes`).
- **Relational 1:1 Mechanics in SQL:** How a One-to-One relationship in PostgreSQL is physically implemented as a Foreign Key with a `UNIQUE` constraint (`user_id BIGINT NOT NULL UNIQUE`), preventing multiple profile records for a single user.
- **Separation of Concerns (Auth vs. HR):** Why isolating authentication credentials (`User`) from operational metadata (`EmployeeProfile`) keeps identity lean while allowing business-specific details to evolve independently.
- **JWT Authentication Architecture:** The purpose of the short-lived **Access Token** (authorizes API requests via `Authorization: Bearer <token>`) vs. the longer-lived **Refresh Token** (renews the access token without prompting for credentials).
- **Custom Claims in JWTs:** How embedding user metadata (`role`, `username`, `email`) into token payloads reduces round-trip database queries for client-side authorization.
- **CORS (Cross-Origin Resource Sharing):** Why browsers enforce same-origin policies between `http://localhost:5173` (React) and `http://127.0.0.1:8000` (Django), and how `django-cors-headers` safely allows cross-origin communication.
- **Client-Side Auth State:** How React's Context API (`AuthContext`) manages authenticated user state and injects JWT tokens into outgoing API requests.

---

### 2. What We Implemented

#### Backend (Django 5.2 + DRF + PostgreSQL 18)
- Initialized the Python virtual environment and installed core backend dependencies (`Django`, `djangorestframework`, `djangorestframework-simplejwt`, `psycopg 3`, `django-cors-headers`, `python-dotenv`).
- Structured a modular Django architecture: `config/`, `apps/common/`, and `apps/accounts/`.
- Created an abstract base model `TimeStampedModel` providing self-updating `created_at` and `updated_at` timestamps.
- Implemented the custom `User` model with 5 primary RBAC choices (`ADMIN`, `SALES_REP`, `PURCHASING_OFFICER`, `WAREHOUSE_MANAGER`, `FINANCE`).
- Implemented `EmployeeProfile` model with a 1:1 relationship to `User` (`on_delete=models.CASCADE`).
- Created custom JWT serializers (`BizFlowTokenObtainPairSerializer`) injecting user metadata into the token response payload.
- Built reusable DRF RBAC permission classes (`IsAdmin`, `IsSalesRep`, `IsPurchasingOfficer`, `IsWarehouseManager`, `IsFinance`).
- Built a custom management command (`python manage.py seed_users`) that seeds test accounts across all 5 roles.
- Configured CORS middleware for React Vite development server (`http://localhost:5173`).

#### Frontend (React 18 + Vite)
- Scaffolding in `frontend/` with clean dark-mode UI styling and `lucide-react` icons.
- Centralized API client (`src/api/client.js`) with automatic JWT Bearer token attachment.
- Global authentication context (`src/context/AuthContext.jsx`) handling login, logout, and profile hydration.
- Responsive `LoginPage` with quick-fill test account buttons.
- Authenticated `Navbar` with role-colored badges and user identification.
- `DashboardPage` displaying employee profile metadata and module navigation cards.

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
| `frontend/package.json` | Created | React 18, Vite, Lucide React dependencies. |
| `frontend/vite.config.js` | Created | Vite configuration for port 5173. |
| `frontend/src/api/client.js` | Created | API client with Bearer token injection. |
| `frontend/src/context/AuthContext.jsx` | Created | Global auth state management. |
| `frontend/src/components/Navbar.jsx` | Created | Top navigation bar with role badge and logout. |
| `frontend/src/pages/LoginPage.jsx` | Created | Sign-in page with quick-fill test accounts. |
| `frontend/src/pages/DashboardPage.jsx` | Created | Operational dashboard and module overview. |
| `frontend/src/App.jsx` | Created | Root auth wrapper. |

---

### 4. Database Changes
- **Target Database:** `bizflow` (PostgreSQL 18.1 on `localhost:5432`, owner `bizflow_user`).
- **Migrations Applied:**
  - `accounts.0001_initial` (created `users` and `employee_profiles` with identity PKs and unique indexes).
  - Django system migrations (`auth`, `contenttypes`, `admin`, `sessions`).
- **Seeded Accounts in Database:**
  - `admin` (ADMIN)
  - `sales_rep` (SALES_REP)
  - `purchasing_user` (PURCHASING_OFFICER)
  - `warehouse_user` (WAREHOUSE_MANAGER)
  - `finance_user` (FINANCE)

---

### 5. API Endpoints Created & Verified

| HTTP Method | Route | Auth Required | Status |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login/` | Public | **VERIFIED** (Postman & React UI) |
| `POST` | `/api/auth/refresh/` | Public | **VERIFIED** (Programmatic Test) |
| `GET` | `/api/auth/me/` | Bearer JWT | **VERIFIED** (Postman & React UI) |

---

### 6. Tests Personally Performed & Verified

1. **Postman Verification:**
   - Sent `POST /api/auth/login/` with `sales_rep` credentials; received 200 OK with `access` and `refresh` tokens.
   - Sent `GET /api/auth/me/` with `Authorization: Bearer <token>`; received 200 OK in **137ms** returning full user and nested employee details.
2. **Browser End-to-End Verification:**
   - Navigated to `http://localhost:5173`.
   - Logged in via UI as `sales_rep` (`Alice Walker`); verified transition to dashboard displaying blue `SALES_REP` badge and `EMP-SLS-001`.
   - Tested logout and re-login across different roles.

---

### 7. Next Logical Development Step
- **Phase 2: CRM Module — Leads, Customers, Contacts & Lead-to-Customer Conversion**
  - **STATUS: COMPLETE**
  - Models created: `Lead`, `Customer`, `Contact`, `Opportunity`.
  - Migrations applied: `crm.0001_initial`.
  - Atomic Service implemented: `LeadService.convert_lead` with `@transaction.atomic`.
  - DRF ViewSets & action endpoint: `POST /api/crm/leads/{id}/convert/`.
  - Frontend: `CRMPage.jsx` with tabs for Leads, Customers, Opportunities, "New Lead" modal, and "Convert Lead" modal.
  - Verification: Automated test passed creating lead, converting lead to Customer + Contact + Opportunity, and preventing double-conversion with `400 Bad Request`.

---

## Session 2: CRM Module (Phase 2)
**Date:** November 30, 2026  
**Milestone:** Phase 2 — CRM Pipeline & Atomic Lead Conversion Workflow  
**Status:** **PHASE 2 COMPLETE** (Verified Backend & UI)

### Key Achievements:
1. **Database Schema:** Created tables `leads`, `customers`, `contacts`, and `opportunities` with strict constraints (`OneToOneField` from Customer to Lead, `ForeignKey` with `CASCADE` for Contacts, `PROTECT` for Opportunities).
2. **ACID Transaction:** Enforced `@transaction.atomic` in `LeadService.convert_lead` so that creating a customer, creating a primary contact, creating an opportunity, and updating lead status either all succeed together or all rollback on error.
3. **Double-Conversion Protection:** Added `select_for_update()` row locking to prevent race conditions during lead conversion.
4. **React CRM Interface:** Built a full interactive CRM view in `frontend/src/pages/CRMPage.jsx` connected to the live DRF API.

### Next Milestone:
- **Phase 3: Catalog, Suppliers & Inventory Ledger**
  - **STATUS: COMPLETE**
  - Models created: `Product`, `ProductInventory` (1:1 with check constraints), `Supplier`, `SupplierProduct` (explicit M:N), `StockMovement` (immutable ledger).
  - Signal: Automatically creates `ProductInventory` upon `Product` creation.
  - Service: `InventoryService.adjust_stock` with `@transaction.atomic` and row-level locking (`select_for_update`).
  - DRF ViewSets & action: `/api/inventory/products/`, `/api/inventory/products/{id}/adjust-stock/`, `/api/inventory/suppliers/`, `/api/inventory/supplier-products/`, `/api/inventory/stock-movements/`.
  - Frontend: `InventoryPage.jsx` with Product Catalog, Supplier Directory, Stock Adjustment modal, and immutable Stock Ledger tab.

---

## Session 3: Inventory & Supply Ledger (Phase 3)
**Date:** December 1, 2026  
**Milestone:** Phase 3 — Product Catalog, Operational Stock Counters & Audit Ledger  
**Status:** **PHASE 3 COMPLETE** (Verified End-to-End)

### Key Architectural Concepts Implemented:
1. **Computed Available Stock:** Calculated dynamically as `quantity_available = max(0, quantity_on_hand - quantity_reserved)` to avoid database update anomalies and data desynchronization.
2. **Catalog vs. Inventory Separation:** Separated static master details (`products`) from frequently-mutated counters (`product_inventory`) to isolate row locks during concurrent order reservations.
3. **M:N Relationship with Attributes:** Modeled Suppliers and Products via an explicit `supplier_products` through-table storing `supplier_unit_cost` and `lead_time_days`.
4. **Immutable Audit Ledger:** All physical adjustments create an append-only row in `stock_movements`, ensuring historical auditability.

### Next Milestone:
- **Phase 4: Procurement & Inbound Goods Receiving (ERP)**
  - **STATUS: COMPLETE**
  - Models created: `PurchaseOrder`, `PurchaseOrderItem`, `PurchaseReceipt`, `PurchaseReceiptItem`.
  - Migrations applied: `purchasing.0001_initial`.
  - Atomic Service: `PurchasingService.submit_purchase_order` and `PurchasingService.receive_goods` with `@transaction.atomic`.
  - Over-receiving protection: Blocks receiving more than ordered with 400 validation error.
  - Automatic inventory update: Confirming receipt atomically adds `quantity_on_hand` and appends `PURCHASE_RECEIPT` into `stock_movements`.
  - DRF ViewSets & actions: `POST /api/purchasing/purchase-orders/{id}/submit/`, `POST /api/purchasing/purchase-orders/{id}/receive-goods/`.
  - Frontend: `PurchasingPage.jsx` with Purchase Orders list, Goods Receipts (GRN) tab, New PO modal, and Goods Receiving modal.

---

## Session 4: Procurement & Inbound Goods Receiving (Phase 4)
**Date:** December 1, 2026  
**Milestone:** Phase 4 — Procurement Lifecycle, Partial Delivery Receiving & Inventory Intake  
**Status:** **PHASE 4 COMPLETE** (Verified End-to-End)

### Key Architectural Concepts Implemented:
1. **Preserving Original Commitments:** Tracked `quantity_ordered` separately from `quantity_received` on `purchase_order_items`. Computed `quantity_pending = quantity_ordered - quantity_received` dynamically to preserve audit history and prevent data corruption.
2. **Atomic Partial Deliveries:** Handled partial delivery (e.g. 60 units of 100) by creating a `PurchaseReceipt` (GRN), updating cumulative received counters, incrementing warehouse `product_inventory.quantity_on_hand`, appending an immutable `PURCHASE_RECEIPT` entry into `stock_movements`, and setting PO status to `PARTIALLY_RECEIVED`—all inside a single `@transaction.atomic` block.
3. **Over-receiving Prevention:** Database/service checks block incoming delivery quantities that exceed pending commitment with a structured validation error.
4. **Lifecycle State Machine:** PO smoothly transitions `DRAFT -> ORDERED -> PARTIALLY_RECEIVED -> RECEIVED`.

### Next Milestone:
- **Phase 5: Sales Orders, Order Reservation, Shipments & Customer Invoicing**
  - **STATUS: COMPLETE**
  - Models created: `SalesOrder`, `SalesOrderItem`, `Shipment`, `ShipmentItem`, `Invoice`, `Payment`.
  - Migrations applied: `sales.0001_initial`, `billing.0001_initial`, `billing.0002_initial`.
  - Concurrency & Deadlock Prevention: Sorted product ID locks in `SalesService.confirm_sales_order` to prevent database deadlocks.
  - Stock Reservation & Dispatch: Confirming an order checks available stock and atomically increments `quantity_reserved`; dispatching decrements both `quantity_on_hand` AND `quantity_reserved`, appending `SHIPMENT_OUT` into the immutable `stock_movements` ledger.
  - Billing Engine: `BillingService.generate_invoice` and `BillingService.record_payment` with installment tracking (`balance_due`) and status progression (`ISSUED -> PARTIALLY_PAID -> PAID`).
  - Frontend: `SalesPage.jsx` (Orders & Shipments with dispatch modal) and `BillingPage.jsx` (Invoices & Payments with payment installment modal).

---

## Session 5: Outbound Sales, Fulfillment & Billing Engine (Phase 5)
**Date:** December 1, 2026  
**Milestone:** Phase 5 — Outbound Sales Pipeline, Stock Reservation, Carrier Dispatch & Customer Invoicing  
**Status:** **PHASE 5 COMPLETE** (Verified End-to-End)

### Key Architectural Concepts Implemented:
1. **Deadlock Prevention in High-Concurrency Reservations:** When an order contains multiple SKUs, row locks (`select_for_update()`) are acquired in deterministic ascending order of `product_id`. This prevents classic database deadlocks when two orders reserve overlapping items concurrently.
2. **Dual Counter Fulfillment Update:** Shipped items atomically decrement physical stock (`quantity_on_hand -= qty`) AND release the reservation (`quantity_reserved -= qty`), preventing ghost allocations from poisoning `quantity_available = on_hand - reserved`.
3. **Financial Precision:** Currency computations strictly use Python `Decimal` and PostgreSQL `NUMERIC(12, 2)` to eliminate IEEE 754 floating-point drift during partial invoice settlement.
4. **Complete Lead-to-Cash Loop:** From Lead Conversion -> Account Creation -> Sales Order -> Stock Reservation -> Physical Dispatch -> Customer Invoicing -> Installment Payment Settlement.

### Next Milestone:
- **Phase 6: Executive KPI Dashboard, Analytics & Interview Preparation**
  - **STATUS: COMPLETE**
  - KPI Aggregation Endpoint: `GET /api/common/dashboard-kpis/` using optimized SQL aggregation (`Sum`, `Count`, `F`) across CRM, Inventory, Procurement, Sales, and Finance.
  - Interactive Command Center: Updated `DashboardPage.jsx` with real-time KPI cards (Pipeline Value, On-Hand vs. Reserved Stock, Inbound Procurement, Cash Collected, AR Pending) and one-click navigation to all 5 subsystems.
  - Interview Guide: Created comprehensive `interview-preparation.md` with senior-level architectural defenses covering concurrency locking, normalization trade-offs, financial decimal precision, and the complete Lead-to-Cash lifecycle.

---

## Final Project Status: ALL 6 PHASES COMPLETE
**BizFlow Integrated CRM & ERP is fully operational, verified, and interview-ready.**
