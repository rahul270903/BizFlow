# BizFlow — Integrated Enterprise CRM & ERP Platform

<div align="center">

![BizFlow Architecture](https://img.shields.io/badge/Architecture-Modular%20Monolith-blue?style=for-the-badge&logo=blueprint)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL%2018-ACID%20Engine-336791?style=for-the-badge&logo=postgresql)
![Django](https://img.shields.io/badge/Django%205.2-DRF%20Backend-092E20?style=for-the-badge&logo=django)
![React](https://img.shields.io/badge/React%2018-Vite%20SPA-61DAFB?style=for-the-badge&logo=react)
![JWT](https://img.shields.io/badge/Auth-SimpleJWT%20RBAC-000000?style=for-the-badge&logo=jsonwebtokens)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

<p align="center">
  <strong>A mission-critical B2B enterprise platform engineered to unify the Lead-to-Cash (L2C) and Procure-to-Pay (P2P) lifecycles with row-level concurrency protection, strict ACID transactional boundaries, immutable audit ledgers, and zero-float financial precision.</strong>
</p>

</div>

---

## 📌 Executive Summary

**BizFlow** solves the pervasive operational disconnect between front-office sales and back-office supply chain execution. In standard business architectures, CRM, Warehouse Inventory, Inbound Procurement, and Accounting systems operate as fragmented data silos—leading to stock overselling, ghost inventory, billing discrepancies, and manual reconciliation bottlenecks.

BizFlow eliminates these failure modes by implementing a **strictly typed, domain-driven modular monolith** with a transactional **Service Layer**. Every cross-domain business action—from lead conversion and inventory reservation to goods receipt and multi-installment invoice settlement—is executed with database-level consistency guarantees on **PostgreSQL 18** and **Django REST Framework**, wrapped in a responsive, high-craft **React 18** interface.

---

## 🏢 Core System Modules

BizFlow encompasses 6 fully integrated enterprise subsystems:

```
                                  ┌──────────────────────────────┐
                                  │   BIZFLOW CORE PLATFORM      │
                                  └──────────────┬───────────────┘
                                                 │
         ┌───────────────────┬───────────────────┼───────────────────┬───────────────────┐
         │                   │                   │                   │                   │
         ▼                   ▼                   ▼                   ▼                   ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
│   CRM PIPELINE  │ │   INVENTORY &   │ │   INBOUND ERP   │ │  OUTBOUND SALES │ │    BILLING &    │
│                 │ │  AUDIT LEDGER   │ │   PROCUREMENT   │ │  & FULFILLMENT  │ │   SETTLEMENT    │
├─────────────────┤ ├─────────────────┤ ├─────────────────┤ ├─────────────────┤ ├─────────────────┤
│ • Leads Intake  │ │ • Catalog Master│ │ • PO Lifecycles │ │ • Orders & Items│ │ • AR Invoices   │
│ • B2B Accounts  │ │ • Dual Counters │ │ • Goods Receipts│ │ • Deadlock-Free │ │ • Installments  │
│ • Key Contacts  │ │ • Dynamic Avail │ │ • Over-Receive  │ │   Reservations  │ │ • Exact Decimal │
│ • Opportunities │ │ • Append Ledger │ │   Guardrails    │ │ • Carrier Ships │ │ • Zero Float    │
└─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘ └─────────────────┘
```

1. **CRM & Pipeline Management (`apps/crm`)**: Prospect lifecycle tracking from unverified inquiry to qualified lead, with single-click atomic conversion into corporate Customer Accounts, Contacts, and Opportunity deals.
2. **Catalog & Inventory Master (`apps/inventory`)**: Physical product masters with isolated high-frequency operational counters (`quantity_on_hand`, `quantity_reserved`), dynamically computed available stock, multi-vendor supplier directory, and an append-only audit trail (`stock_movements`).
3. **Inbound Procurement ERP (`apps/purchasing`)**: Vendor Purchase Orders (PO) with partial receiving workflows, Goods Received Notes (GRN), and over-receiving validation safeguards that automatically increment physical warehouse stock upon delivery confirmation.
4. **Outbound Sales & Fulfillment (`apps/sales`)**: Multi-item customer sales orders featuring concurrency-safe stock reservation locks, automatic fulfillment tracking, and warehouse carrier dispatch that simultaneously decrements physical on-hand stock and releases reserved allocations.
5. **Billing & Financial Settlement (`apps/billing`)**: Commercial invoice generation linked directly to sales orders, handling multi-installment payment collections, automatic balance tracking, and status progression (`ISSUED` → `PARTIALLY_PAID` → `PAID`) using strict fixed-point arithmetic.
6. **Executive Command Center (`apps/common`)**: Real-time aggregated business intelligence querying live database metrics (pipeline revenue, warehouse volume, open commitments, accounts receivable, and cash collections) in single SQL operations.
7. **Identity, RBAC & Settings (`apps/accounts`)**: User management, employee HR profiles (1:1), JWT token issuance with custom claim hydration, and administrative role assignment across 5 primary roles (`ADMIN`, `SALES_REP`, `PURCHASING_OFFICER`, `WAREHOUSE_MANAGER`, `FINANCE`).

---

## 💎 Architectural Highlights & Engineering Excellence

### 1. Concurrency-Safe, Deadlock-Free Stock Reservations
In high-volume e-commerce and wholesale operations, concurrent checkout requests for identical SKUs can trigger "lost update" anomalies or database deadlocks.
- **Selective Row Locking:** During order confirmation (`SalesService.confirm_sales_order`), BizFlow queries `product_inventory` records using `select_for_update()`, acquiring PostgreSQL row-level exclusive locks.
- **Deterministic Primary Key Ordering:** To eliminate circular wait states (deadlocks) when two sales orders share overlapping products in different orders, the system **sorts all `product_id`s in ascending order** prior to locking.
- **Computed Availability Guard:** Inside the lock boundary, `quantity_available = quantity_on_hand - quantity_reserved` is evaluated. If stock is insufficient, the transaction rolls back cleanly with a `400 Bad Request` before any modification occurs.

### 2. Lock Isolation via 1:1 Normalization
- Static catalog attributes (SKU, title, category, description, selling price) are partitioned into `products`.
- Dynamic, high-mutation counters (`quantity_on_hand`, `quantity_reserved`) live in a dedicated `product_inventory` table with a `OneToOneField`.
- **Engineering Advantage:** Browsing products or generating catalog listings never blocks on row-level locks triggered during warehouse inventory transactions or customer checkouts.

### 3. Append-Only Immutable Stock Audit Ledger
- Silently mutating stock counters without an audit trail makes enterprise compliance impossible.
- Every state mutation in BizFlow (manual stock adjustments, inbound PO goods receipt, or customer dispatch) automatically writes an immutable entry into `stock_movements` storing:
  - `product_id`, signed `quantity_delta`
  - `movement_type` (`MANUAL_ADJUSTMENT`, `PURCHASE_RECEIPT`, `SHIPMENT_OUT`, `TRANSFER`)
  - `reference_id` (GRN number or Shipment number)
  - `created_by` (authenticated employee who authorized the action)

### 4. Zero-Float Financial Math
- Floating-point arithmetic (`FLOAT`, `DOUBLE`, IEEE 754) introduces binary fractional rounding errors (e.g., `0.1 + 0.2 = 0.30000000000000004`), which corrupts accounts receivable balances over multiple partial installments.
- BizFlow strictly enforces Python's `Decimal` class across the service layer and PostgreSQL's `NUMERIC(12, 2)` across all monetary schema columns (`unit_price`, `total_amount`, `amount_paid`, `balance_due`).

### 5. Multi-Table ACID Transactional Boundaries
All multi-step operational workflows are wrapped in Django's `@transaction.atomic` blocks. If any sub-operation fails (e.g., validation failure, network disconnect, or constraint violation), the entire transaction aborts, ensuring the database never remains in a corrupted, half-finished state.

---

## 🔄 End-to-End Core Workflows

### 1. Lead-to-Cash (L2C) Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor SalesRep as Sales Representative
    participant CRM as LeadService
    participant Sales as SalesService
    participant WH as Warehouse Dispatch
    participant Finance as BillingService
    participant DB as PostgreSQL 18

    SalesRep->>CRM: Convert Lead (Acme Corp)
    Note over CRM,DB: @transaction.atomic
    CRM->>DB: Insert Customer + Contact + Opportunity
    CRM->>DB: Update Lead status = 'CONVERTED'

    SalesRep->>Sales: Create Sales Order (50x SKU-MON-27)
    Sales->>DB: Insert SalesOrder + Items (DRAFT)

    SalesRep->>Sales: Confirm Sales Order
    Note over Sales,DB: @transaction.atomic + select_for_update() sorted
    Sales->>DB: Lock product_inventory by product_id ASC
    Sales->>DB: Verify available >= 50
    Sales->>DB: Increment quantity_reserved += 50
    Sales->>DB: Update SalesOrder status = 'CONFIRMED'

    WH->>Sales: Dispatch Shipment (Carrier Tracking #)
    Note over Sales,DB: @transaction.atomic
    Sales->>DB: Decrement quantity_on_hand -= 50
    Sales->>DB: Decrement quantity_reserved -= 50
    Sales->>DB: Insert stock_movements (delta = -50, SHIPMENT_OUT)
    Sales->>DB: Insert Shipment record (status = 'DISPATCHED')

    Finance->>Finance: Generate Commercial Invoice
    Finance->>DB: Insert Invoice (balance_due = $17,450.00)
    Finance->>Finance: Record Customer Wire Installment ($10,000.00)
    Finance->>DB: Insert Payment, update Invoice status = 'PARTIALLY_PAID'
    Finance->>Finance: Record Final Settlement ($7,450.00)
    Finance->>DB: Insert Payment, update Invoice status = 'PAID' (balance_due = $0.00)
```

---

### 2. Procure-to-Pay (P2P) Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Purchasing as Purchasing Officer
    actor Warehouse as Warehouse Receiver
    participant PurchasingSvc as PurchasingService
    participant DB as PostgreSQL 18

    Purchasing->>PurchasingSvc: Create PO (100 units from TechCore)
    PurchasingSvc->>DB: Insert PurchaseOrder (status = 'DRAFT')
    Purchasing->>PurchasingSvc: Submit PO to Supplier
    PurchasingSvc->>DB: Update PurchaseOrder status = 'ORDERED'

    Warehouse->>PurchasingSvc: Inbound Delivery Arrives (Partial: 60 units)
    Note over PurchasingSvc,DB: @transaction.atomic
    PurchasingSvc->>DB: Verify received_qty (60) <= pending_qty (100)
    PurchasingSvc->>DB: Update PO item quantity_received = 60
    PurchasingSvc->>DB: Increment product_inventory.quantity_on_hand += 60
    PurchasingSvc->>DB: Insert stock_movements (delta = +60, PURCHASE_RECEIPT)
    PurchasingSvc->>DB: Insert PurchaseReceipt (GRN-2026-0001)
    PurchasingSvc->>DB: Update PO status = 'PARTIALLY_RECEIVED'

    Warehouse->>PurchasingSvc: Second Delivery Arrives (Remaining: 40 units)
    PurchasingSvc->>DB: Increment quantity_on_hand += 40, append GRN-2026-0002
    PurchasingSvc->>DB: Update PO status = 'RECEIVED' (100% Fulfilled)
```

---

## 🗄️ Relational Database Schema (21 Domain Tables)

The database schema is divided into 6 cohesive domains running on PostgreSQL 18:

| Domain | Table Name | Purpose & Primary Constraints |
| :--- | :--- | :--- |
| **Identity & HR** | `users` | Custom auth entity with RBAC role choices, email index, and active flags. |
| | `employee_profiles` | `OneToOneField` to `users` holding employee ID, department, and phone. |
| **CRM** | `leads` | Inbound commercial prospects with status tracking (`NEW`, `CONTACTED`, `CONVERTED`, `LOST`). |
| | `customers` | B2B accounts spawned from leads (`OneToOneField` to `leads`). |
| | `contacts` | Corporate stakeholders linked to `customers` (`ForeignKey` `CASCADE`). |
| | `opportunities` | Deal revenue pipeline with stage progression and estimated close dates. |
| **Inventory** | `products` | Master commercial catalog (SKU, title, category, retail price, cost). |
| | `product_inventory` | `OneToOneField` to `products` isolating `quantity_on_hand` and `quantity_reserved`. |
| | `suppliers` | Vendor entities supplying materials and catalog goods. |
| | `supplier_products` | Explicit M:N junction storing vendor-specific unit costs and lead times. |
| | `stock_movements` | Immutable audit ledger tracking all signed inventory counter adjustments. |
| **Procurement** | `purchase_orders` | Supplier procurement documents with lifecycle state machine. |
| | `purchase_order_items` | Line items tracking both `quantity_ordered` and `quantity_received`. |
| | `purchase_receipts` | Goods Received Notes (GRN) capturing receipt dates and notes. |
| | `purchase_receipt_items` | Physical line quantities received per delivery intake. |
| **Sales & Shipping** | `sales_orders` | Customer sales orders with total value, status, and shipping addresses. |
| | `sales_order_items` | Order items tracking unit prices, tax rates, and reserved quantities. |
| | `shipments` | Outbound carrier dispatches with tracking numbers and dispatch dates. |
| | `shipment_items` | Specific quantities dispatched against sales order lines. |
| **Billing & Finance** | `invoices` | Commercial accounts receivable invoices with payment terms and balance counters. |
| | `payments` | Monetary installments tied to invoices with payment methods and references. |

---

## 🌐 Complete REST API Surface

### Authentication & Access Control
- `POST /api/auth/login/` — Authenticate credentials and return access + refresh JWT pair with user claims.
- `POST /api/auth/refresh/` — Rotate access token using valid refresh token.
- `GET /api/auth/me/` — Retrieve authenticated user profile, employee profile, and permission flags.
- `GET /api/auth/users/` — Administrative user list (Admin only).
- `PATCH /api/auth/users/{id}/` — Modify employee roles, active states, and permissions (Admin only).

### CRM Subsystem
- `GET /api/crm/leads/` | `POST /api/crm/leads/` — List and create prospects.
- `POST /api/crm/leads/{id}/convert/` — Atomically convert a lead into a Customer, Contact, and Opportunity.
- `GET /api/crm/customers/` — Query corporate accounts and client profiles.
- `GET /api/crm/contacts/` — Retrieve corporate contact directories.
- `GET /api/crm/opportunities/` — Pipeline valuation, stage progression, and win-rate analysis.

### Catalog & Inventory Subsystem
- `GET /api/inventory/products/` | `POST /api/inventory/products/` — Master catalog management.
- `POST /api/inventory/products/{id}/adjust-stock/` — Authorize a physical inventory adjustment and log ledger delta.
- `GET /api/inventory/suppliers/` — Supplier directory and vendor metadata.
- `GET /api/inventory/stock-movements/` — Append-only audit history of all inventory mutations.

### Procurement Subsystem
- `GET /api/purchasing/purchase-orders/` | `POST /api/purchasing/purchase-orders/` — Inbound supply orders.
- `POST /api/purchasing/purchase-orders/{id}/submit/` — Transition draft PO to ordered state.
- `POST /api/purchasing/purchase-orders/{id}/receive-goods/` — Record partial/full inbound goods receipt and update stock.
- `GET /api/purchasing/purchase-receipts/` — Inbound Goods Received Notes (GRN) directory.

### Sales & Outbound Fulfillment
- `GET /api/sales/sales-orders/` | `POST /api/sales/sales-orders/` — Customer orders.
- `POST /api/sales/sales-orders/{id}/confirm/` — Lock and reserve warehouse inventory.
- `POST /api/sales/sales-orders/{id}/dispatch/` — Create carrier shipment, decrement physical stock, release reservation.
- `GET /api/sales/shipments/` — Outbound dispatch records and carrier tracking numbers.

### Billing & Accounts Receivable
- `GET /api/billing/invoices/` | `POST /api/billing/invoices/` — Commercial invoice management.
- `POST /api/billing/invoices/generate-from-order/` — Auto-generate invoice from confirmed sales order.
- `POST /api/billing/invoices/{id}/record-payment/` — Post installment payment with overpayment guards.
- `GET /api/billing/payments/` — Payment transaction history and audit ledger.

### Executive Command Center
- `GET /api/common/dashboard-kpis/` — Optimized SQL aggregation returning live pipeline revenue, physical stock counts, open procurement commitments, and cash collections.

---

## 🎨 Frontend Architecture & UX Engineering

The frontend is a single-page application built on **React 18** and **Vite**, prioritizing immediate responsiveness, zero Cumulative Layout Shift (CLS), and fluid keyboard navigation:

- **Misty Slate-Blue & Deep Navy Design System:** Clean corporate interface utilizing high-contrast typography (`Inter` via Google Fonts, `font-variant-numeric: tabular-nums` for precision financial metrics).
- **Persistent Layout Shell (`Sidebar.jsx` & `Navbar.jsx`):** Navigation remains mounted across route transitions to prevent jarring screen reloads.
- **Global Command Palette (`Ctrl + K` / `Cmd + K`):** Instant spotlight search and view-switching accessible from any screen.
- **Layout-Matched Skeleton Loaders (`SkeletonLoader.jsx`):** Eliminates layout shifts by rendering placeholder skeletons during data fetching.
- **Split-Screen Enterprise Login:** Polished authentication screen featuring brand showcase, product highlights, and single-click quick-fill role cards for rapid testing.
- **Optimistic UI & Debounced Search:** Client-side filters utilize debounced inputs (`useDebouncedValue`) and cancel stale in-flight requests.

---

## 👥 Pre-Configured Test Accounts (RBAC)

All seed accounts share the default development password: **`Password123!`**

| Name | Username | Role Badge | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin` | `ADMIN` (Red) | Full system-wide access, user role management, system settings. |
| **Alice Walker** | `sales_rep` | `SALES_REP` (Blue) | CRM leads, opportunity pipeline, customer sales orders. |
| **Bob Martinez** | `purchasing_user` | `PURCHASING_OFFICER` (Cyan) | Vendor directory, purchase orders, inbound goods intake. |
| **Charlie Davis** | `warehouse_user` | `WAREHOUSE_MANAGER` (Amber) | Physical inventory adjustments, carrier dispatch, GRN inspection. |
| **Diana Prince** | `finance_user` | `FINANCE` (Purple) | Commercial invoicing, installment processing, financial reporting. |

---

## 🚀 Local Installation & Setup Guide

### 1. Prerequisites
- **Python:** `3.12+`
- **Node.js:** `18.x` or `20.x`
- **PostgreSQL:** `16+` or `18.x`
- **Git**

---

### 2. Database Provisioning (PostgreSQL)
Open your PostgreSQL shell (`psql`) and run:

```sql
CREATE DATABASE bizflow;
CREATE USER bizflow_user WITH PASSWORD 'bizflow_secure_password';
GRANT ALL PRIVILEGES ON DATABASE bizflow TO bizflow_user;
ALTER DATABASE bizflow OWNER TO bizflow_user;
```

---

### 3. Backend Setup (Django & DRF)

```bash
# 1. Navigate to the backend directory
cd d:/BIZFLOW/backend

# 2. Create and activate a Python virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
# Copy template and edit with your database credentials:
cp .env.example .env

# 5. Run database migrations
python manage.py migrate

# 6. Seed initial RBAC users and sample data
python manage.py seed_users

# 7. Start the Django development server
python manage.py runserver 127.0.0.1:8000
```

Backend API will be active at: `http://127.0.0.1:8000/api/`  
Django Administration: `http://127.0.0.1:8000/admin/`

---

### 4. Frontend Setup (React & Vite)

```bash
# 1. Navigate to the frontend directory
cd d:/BIZFLOW/frontend

# 2. Install dependencies
npm install

# 3. Start the Vite development server
npm run dev
```

Frontend application will be accessible at: `http://localhost:5173/`

---

## 🧪 Testing & Verification

### Running Automated Backend Tests
BizFlow includes comprehensive automated test suites covering authentication, CRM atomic conversions, stock reservations, procurement receiving, and billing:

```bash
cd backend
python manage.py test
```

### Manual Verification Checklist
1. **Authentication:** Sign in via `http://localhost:5173` using any role card.
2. **CRM to Customer:** Convert a lead under the CRM Pipeline tab and verify the customer record is created.
3. **Inventory & Ledger:** Adjust a stock count and verify an append-only row appears in the Movement Ledger.
4. **Procurement GRN:** Create a PO, receive a partial delivery, and observe the immediate increase in warehouse on-hand stock.
5. **Sales Order & Fulfillment:** Create a sales order, confirm it (reserving stock), and dispatch it to decrement both on-hand and reserved inventory.
6. **Billing:** Generate an invoice for the sales order and apply an installment payment to verify balance calculation.
7. **Command Center:** Return to the Dashboard and verify KPI cards update in real time.

---

## 📚 Technical Interview Preparation Guide
For a deep-dive technical defense of the architectural decisions, database trade-offs, and concurrency strategies implemented in BizFlow, consult:
📄 **[interview-preparation.md](file:///d:/BIZFLOW/interview-preparation.md)**

---

## 📄 License
This project is open-source under the [MIT License](LICENSE).
