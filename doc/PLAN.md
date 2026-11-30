# Implementation Plan — BizFlow

**Document Status:** Working Execution Roadmap  
**Framework:** Phased Foundation-First Build  
**Source of Truth:** `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `AGENTS.md`  

---

## Phase Summary & Dependencies

```
[Phase 1: Backend Foundation & Auth (COMPLETE)]
                     │
                     ▼
[Phase 2: Frontend Foundation & Auth Shell]
                     │
                     ▼
[Phase 3: Master Data & Inventory Engine (Products, Customers, Suppliers)]
                     │
                     ▼
[Phase 4: Inbound & Outbound Operations (Purchase Orders & Sales Orders)]
                     │
                     ▼
[Phase 5: Warehouse Fulfillment & Atomic Stock Ledger]
                     │
                     ▼
[Phase 6: Finance & Invoicing Module]
                     │
                     ▼
[Phase 7: Role Dashboards & Final Production Hardening]
```

---

## Phase 1: Foundation, PostgreSQL Integration & Auth Engine *(STATUS: COMPLETE)*
- **Goal:** Set up PostgreSQL database, custom user model, and role-based JWT authentication engine.
- **Implemented:**
  - `apps/common/models.py` (`TimeStampedModel`)
  - `apps/accounts/models.py` (`User` with 5 roles, `EmployeeProfile`)
  - JWT auth endpoints (`/api/auth/login/`, `/api/auth/refresh/`, `/api/auth/me/`)
  - Seed command (`python manage.py seed_users`)
  - DRF RBAC permissions (`IsAdmin`, `IsSalesRep`, `IsPurchasingOfficer`, `IsWarehouseManager`, `IsFinance`)

---

## Phase 2: Frontend Foundation & Auth Shell
- **Goal:** Establish production-ready React Vite SPA with Tailwind CSS, Axios interceptors, authentication state management, and protected role-based routing.
- **Tasks:**
  1. Initialize `frontend/` using Vite + React with TypeScript / Tailwind CSS matching `DESIGN.md` tokens.
  2. Implement `src/api/client.js` with Axios instance, automatic Bearer JWT attachment, and silent refresh interceptor on 401s.
  3. Build `AuthContext` to manage user identity, role, tokens, and login/logout lifecycle.
  4. Build reusable UI components: `Button`, `Input`, `Badge`, `Card`, `Spinner`, `Modal`.
  5. Build `LoginPage` (`/login`) with form validation and error handling.
  6. Build `AppLayout` with persistent dark slate sidebar, responsive top bar with user profile/role badge, and dynamic navigation links scoped to user roles.
  7. Implement `ProtectedRoute` and `RoleRoute` guards in React Router.
- **Files Affected:**
  - `frontend/package.json`
  - `frontend/vite.config.ts`, `frontend/tailwind.config.js`
  - `frontend/src/api/client.js`
  - `frontend/src/context/AuthContext.jsx`
  - `frontend/src/components/common/*`
  - `frontend/src/layouts/AppLayout.jsx`
  - `frontend/src/pages/LoginPage.jsx`
  - `frontend/src/routes/AppRoutes.jsx`
- **Dependencies:** Backend Auth endpoints running at `http://127.0.0.1:8000/api/auth/`.
- **Completion Criteria:** User can log in as any seeded user, see role-appropriate sidebar navigation links, refresh the page without losing state, and log out cleanly.

---

## Phase 3: Master Data & Inventory Catalog (Products, Customers, Suppliers)
- **Goal:** Create backend models, migrations, serializers, and frontend screens for Products/Inventory, Customers, and Suppliers.
- **Tasks:**
  1. **Backend `apps/inventory`:**
     - Implement `Product` model with `sku`, `name`, `unit_price`, `unit_cost`, `current_stock`, `reorder_threshold`.
     - Create and run migration `inventory.0001_initial`.
     - Implement `ProductSerializer` and DRF `ProductViewSet` with search and RBAC permissions (`ADMIN` / `PURCHASING_OFFICER` for write; all for read).
  2. **Backend `apps/sales` (Customer Master):**
     - Implement `Customer` model with billing/shipping address.
     - Implement `CustomerSerializer` and `CustomerViewSet`.
  3. **Backend `apps/purchasing` (Supplier Master):**
     - Implement `Supplier` model with payment terms.
     - Implement `SupplierSerializer` and `SupplierViewSet`.
  4. **Frontend Screens:**
     - `/inventory`: Product table with search, SKU badge, low-stock badge, and "Add Product" modal.
     - `/customers`: Customer list and creation drawer.
     - `/suppliers`: Supplier list and creation drawer.
- **Files Affected:**
  - `backend/apps/inventory/*`
  - `backend/apps/sales/models.py`, `backend/apps/sales/serializers.py`, `backend/apps/sales/views.py`
  - `backend/apps/purchasing/models.py`, `backend/apps/purchasing/serializers.py`, `backend/apps/purchasing/views.py`
  - `frontend/src/pages/InventoryPage.jsx`, `frontend/src/pages/CustomersPage.jsx`, `frontend/src/pages/SuppliersPage.jsx`
- **Tests Required:**
  - Unit tests verifying SKU uniqueness and numeric constraints (`unit_price >= 0`).
  - DRF permissions tests verifying unauthorized roles cannot create/edit products or suppliers.
- **Completion Criteria:** Products, Customers, and Suppliers can be listed, searched, created, and updated with validation.

---

## Phase 4: Procurement & Sales Transactions (POs & SOs)
- **Goal:** Implement transactional order processing with nested line items and lifecycle state machines.
- **Tasks:**
  1. **Backend Purchase Orders (`apps/purchasing`):**
     - Implement `PurchaseOrder` (`DRAFT`, `ORDERED`, `RECEIVED`, `CANCELLED`) and `PurchaseOrderItem`.
     - Endpoint to submit PO (`POST /api/purchasing/orders/{id}/order/`).
  2. **Backend Sales Orders (`apps/sales`):**
     - Implement `SalesOrder` (`DRAFT`, `CONFIRMED`, `SHIPPED`, `CANCELLED`) and `SalesOrderItem`.
     - Endpoint to confirm SO (`POST /api/sales/orders/{id}/confirm/`) checking stock availability.
  3. **Frontend Order Management:**
     - `/purchase-orders`: List view with status badges; `/purchase-orders/new` order creation form with dynamic line item addition and cost tally.
     - `/sales-orders`: List view with status filters; `/sales-orders/new` order creation form with dynamic line items and price tally.
     - Order detail pages showing line items, totals, and action buttons ("Confirm Order", "Mark as Ordered").
- **Files Affected:**
  - `backend/apps/purchasing/models.py`, `serializers.py`, `views.py`
  - `backend/apps/sales/models.py`, `serializers.py`, `views.py`
  - `frontend/src/pages/PurchaseOrdersPage.jsx`, `frontend/src/pages/SalesOrdersPage.jsx`
- **Completion Criteria:** Sales reps can draft and confirm orders; Purchasing officers can draft and issue POs with computed totals.

---

## Phase 5: Warehouse Fulfillment & Atomic Stock Ledger
- **Goal:** Implement the physical inventory engine with atomic transactions, row-level locking, and immutable stock movement audits.
- **Tasks:**
  1. **Backend Stock Movement Engine:**
     - Implement `StockMovement` model in `apps/inventory`.
     - Implement `ship_sales_order` action with `@transaction.atomic` and `select_for_update()` to decrement stock and log movement.
     - Implement `receive_purchase_order` action with `@transaction.atomic` to increment stock and log movement.
     - Implement manual stock adjustment endpoint (`POST /api/inventory/adjustments/`).
  2. **Warehouse Frontend Screens:**
     - `/warehouse/receiving`: Open POs queue for dock receiving with one-click "Receive Goods" action.
     - `/warehouse/fulfillment`: Confirmed orders queue with "Pick & Ship" action.
     - Product detail view `/inventory/:id` displaying immutable stock movement ledger.
- **Files Affected:**
  - `backend/apps/inventory/models.py`, `views.py`, `services.py`
  - `frontend/src/pages/WarehouseReceivingPage.jsx`, `frontend/src/pages/WarehouseFulfillmentPage.jsx`
- **Tests Required:**
  - Concurrency test verifying stock cannot drop below zero during simultaneous checkout/shipment.
  - Rollback test verifying that if one line item fails during fulfillment, all stock deductions are reverted.
- **Completion Criteria:** Warehouse manager receives goods and dispatches shipments, updating inventory atomically and logging every movement.

---

## Phase 6: Finance & Invoicing Module
- **Goal:** Connect fulfilled sales orders to customer billing and payment settlement.
- **Tasks:**
  1. **Backend Invoicing (`apps/finance`):**
     - Implement `Invoice` model linked 1:1 to `SalesOrder`.
     - Endpoint to generate invoice from shipped/confirmed order (`POST /api/finance/invoices/generate-from-order/{id}/`).
     - Endpoint to mark invoice paid (`POST /api/finance/invoices/{id}/pay/`).
  2. **Frontend Finance Screens:**
     - `/finance/invoices`: Invoice list with payment status pills (`ISSUED`, `PAID`, `OVERDUE`).
     - Invoice print/detail view with customer billing details and line items.
- **Files Affected:**
  - `backend/apps/finance/models.py`, `serializers.py`, `views.py`, `urls.py`
  - `frontend/src/pages/InvoicesPage.jsx`, `frontend/src/pages/InvoiceDetailPage.jsx`
- **Completion Criteria:** Finance team can generate invoices from sales orders and record customer payments.

---

## Phase 7: Executive Dashboards & Production Hardening
- **Goal:** Provide tailored KPIs per user role, perform end-to-end integration testing, and verify production security.
- **Tasks:**
  1. **Dashboard Endpoint & UI:**
     - `GET /api/dashboard/summary/` aggregating metrics based on `request.user.role`.
     - Dynamic `/dashboard` screen rendering role-relevant KPI cards and activity feeds.
  2. **Security & Production Audit:**
     - Run backend automated test suite across all apps.
     - Verify environment variable separation (`DEBUG=False` checks).
     - Verify CORS, PBKDF2 password hashing, and token expiration lifecycles.
- **Completion Criteria:** Full Quote-to-Cash and Procure-to-Pay flow runs seamlessly end-to-end with verified role permissions.

---

## Recommended First Task

**Execute Prompt 8: Project Setup Prompt (Phase 2 Step 1)**  
Scaffold and initialize the **React Vite frontend** in `d:\BIZFLOW\frontend` with Tailwind CSS, Axios, and base directory layout matching `ARCHITECTURE.md` and `DESIGN.md`.
