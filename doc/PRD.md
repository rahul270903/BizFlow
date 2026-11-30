# Product Requirements Document (PRD) — BizFlow

**Document Status:** Approved Base / Working Source of Truth  
**Version:** 1.0.0  
**Target Delivery:** MVP / Core ERP & Operations Platform  

---

## 1. Problem Statement, Value Proposition & Target Users

### 1.1 Problem Statement
Small-to-medium wholesale, distribution, and manufacturing businesses struggle with operational silos. Sales orders, purchase orders, inventory counts, warehouse fulfillment, and invoice reconciliations are frequently managed across disjointed spreadsheets, email chains, and standalone accounting tools. This fragmentation causes:
- Stockouts and overselling due to delayed inventory sync.
- Purchasing delays leading to unfulfilled customer commitments.
- Human error in manual invoice generation and financial mismatch.
- Complete absence of real-time role-based operational visibility for leadership.

### 1.2 Value Proposition
**BizFlow** is a streamlined, role-driven Enterprise Resource Planning (ERP) & Operations management web application. It unifies the entire quote-to-cash and procure-to-pay lifecycles in real time:
- Sales reps generate quotes and track sales orders.
- Purchasing officers execute supplier purchase orders based on stock needs.
- Warehouse managers fulfill incoming receipts and outgoing shipments with live inventory adjustments.
- Finance teams generate and reconcile customer invoices and supplier bills.
- Administrators oversee corporate health, user access, and audit trails.

### 1.3 Target Users & Personas

| Role / Persona | Core Objectives | Pain Points Addressed |
| :--- | :--- | :--- |
| **Admin (`ADMIN`)** | Organization management, user provisioning, system audits, and executive dashboard metrics. | Lack of single-pane operational oversight; complex permissions management. |
| **Sales Representative (`SALES_REP`)** | Customer relationship tracking, product catalogue browsing, sales order creation, and status tracking. | Selling out-of-stock items; uncertainty on order fulfillment status. |
| **Purchasing Officer (`PURCHASING_OFFICER`)** | Supplier directory maintenance, purchase order (PO) issuing, and inventory replenishment. | Late reorders; disconnected vendor pricing and lead times. |
| **Warehouse Manager (`WAREHOUSE_MANAGER`)** | Stock adjustments, receiving goods from POs, picking/packing/shipping sales orders. | Manual stock counting; misplacement of incoming deliveries. |
| **Finance Specialist (`FINANCE`)** | Customer invoicing, vendor bill entry, payment status tracking, and revenue reporting. | Double data entry from shipping sheets to accounting ledger. |

---

## 2. Core User Journeys & User Stories

### 2.1 User Journey 1: Procure-to-Pay (Purchasing & Inbound Inventory)
1. **Low Stock Detection:** Warehouse Manager or Purchasing Officer identifies that item stock is below reorder thresholds.
2. **PO Creation:** Purchasing Officer drafts a Purchase Order for a specific Supplier, adding items with agreed unit costs.
3. **Approval & Issuing:** Purchasing Officer transitions status to `ORDERED`.
4. **Goods Receipt:** Warehouse Manager inspects delivery, records received quantity at the warehouse dock, and transitions PO to `RECEIVED`. Inventory quantities increment atomically.
5. **Vendor Invoicing:** Finance logs the vendor bill corresponding to the received PO, verifies unit costs, and marks the bill `PAID`.

### 2.2 User Journey 2: Quote-to-Cash (Sales, Fulfillment & Outbound Invoicing)
1. **Order Booking:** Sales Rep creates a Sales Order for an existing Customer, adding available catalog line items.
2. **Stock Reservation & Confirmation:** System checks stock availability. Upon confirmation, items are committed/reserved.
3. **Order Picking & Dispatch:** Warehouse Manager views pending orders, picks stock, packages items, and marks the order as `SHIPPED`. Physical stock decrements atomically.
4. **Customer Invoicing:** Finance generates an Invoice from the completed Sales Order.
5. **Payment Collection:** Finance registers customer payment against the invoice, marking it `PAID`.

### 2.3 User Stories

- **US-01 (Authentication):** As an employee, I want to securely log in with my username and password and receive a role-scoped session so that I can only access features permitted for my role.
- **US-02 (Customer Directory):** As a Sales Rep, I want to create and view customer profiles so that I can associate them with sales orders.
- **US-03 (Product & Inventory Lookup):** As any authorized employee, I want to view real-time stock levels, SKU details, and unit prices so that I can make accurate purchasing or selling decisions.
- **US-04 (Sales Order Processing):** As a Sales Rep, I want to assemble items into a draft order and submit it for fulfillment so that the warehouse can dispatch items.
- **US-05 (Purchase Order Processing):** As a Purchasing Officer, I want to draft and submit purchase orders to suppliers so that stock levels are replenished.
- **US-06 (Warehouse Receipt & Dispatch):** As a Warehouse Manager, I want to confirm receipt of supplier shipments and dispatch sales orders with one click so that inventory balances remain strictly accurate.
- **US-07 (Invoicing & Financial Ledger):** As a Finance Specialist, I want to generate invoices from fulfilled orders and track outstanding balances so that cash flow is accounted for.
- **US-08 (Auditing & User Management):** As an Admin, I want to manage employee accounts and roles so that organization staffing is accurately reflected.

---

## 3. Features & Functional Requirements

### 3.1 Authentication & Profile Module (Implemented in Phase 1)
- **FR-AUTH-1:** JWT-based login (`access` and `refresh` tokens) carrying user claims (`role`, `username`, `email`).
- **FR-AUTH-2:** Token refresh endpoint rotation.
- **FR-AUTH-3:** User profile endpoint (`/api/auth/me/`) delivering user record and nested employee operational details (department, job title, phone).
- **FR-AUTH-4:** Session invalidation and client-side credential clearing upon logout.

### 3.2 Master Data Management (Customers, Suppliers, Products)
- **FR-DATA-1 (Products/SKUs):** CRUD management of products: SKU code (unique), name, description, unit price (selling), unit cost (purchasing), current stock quantity, reorder threshold.
- **FR-DATA-2 (Customers):** CRUD management of customer companies: company name, contact person, email, phone, billing address, shipping address.
- **FR-DATA-3 (Suppliers):** CRUD management of vendor profiles: vendor name, contact person, email, phone, physical address, payment terms.

### 3.3 Inventory Management
- **FR-INV-1 (Stock Ledger):** Real-time tracking of current on-hand quantity per SKU.
- **FR-INV-2 (Stock Movement Log):** Every adjustment (purchase receipt, sales shipment, or manual inventory write-off) must create an immutable stock movement record with timestamp, delta quantity, movement type (`INBOUND`, `OUTBOUND`, `ADJUSTMENT`), and acting user.
- **FR-INV-3 (Stock Alerts):** Visual tagging and filtering for products at or below their reorder threshold.

### 3.4 Sales Orders (Outbound)
- **FR-SO-1:** Create Sales Order with customer selection and multiple line items (Product SKU, Quantity, Unit Price, Total).
- **FR-SO-2:** Sales Order status lifecycle: `DRAFT` -> `CONFIRMED` -> `SHIPPED` -> `CANCELLED`.
- **FR-SO-3:** Prevention of confirmation if on-hand quantity is insufficient.
- **FR-SO-4:** Automatic atomic stock deduction when an order transitions to `SHIPPED`.

### 3.5 Purchase Orders (Inbound)
- **FR-PO-1:** Create Purchase Order with supplier selection and multiple line items (Product SKU, Quantity, Unit Cost, Total).
- **FR-PO-2:** Purchase Order status lifecycle: `DRAFT` -> `ORDERED` -> `RECEIVED` -> `CANCELLED`.
- **FR-PO-3:** Automatic atomic stock addition and movement log entry when PO transitions to `RECEIVED`.

### 3.6 Invoicing & Billing (Finance)
- **FR-FIN-1 (Sales Invoices):** 1-click invoice creation from confirmed/shipped Sales Orders. Statuses: `ISSUED` -> `PAID` -> `OVERDUE` / `CANCELLED`.
- **FR-FIN-2 (Vendor Bills):** Creation of vendor bills matching received Purchase Orders. Statuses: `PENDING` -> `PAID`.
- **FR-FIN-3 (Payment Recording):** Recording date, payment method, and transaction reference for invoices and bills.

### 3.7 Executive Dashboard & Reporting
- **FR-DASH-1:** Overview metrics tailored by role:
  - *Admin:* Revenue, order count, inventory value, active alerts.
  - *Sales Rep:* Personal sales volume, active draft/confirmed orders.
  - *Purchasing:* Active POs, low stock item counts.
  - *Warehouse:* Pending shipments, pending receipts.
  - *Finance:* Unpaid invoices, overdue balances, total accounts payable/receivable.

---

## 4. Roles & Permissions Matrix

| Feature / Resource | Admin | Sales Rep | Purchasing Officer | Warehouse Manager | Finance |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **User & Account Admin** | Full (CRUD) | None | None | None | None |
| **Product Catalog (Read)** | Full | Read | Read | Read | Read |
| **Product Catalog (Write/Edit)**| Full | None | Full | Read | None |
| **Customer Directory** | Full | Full (CRUD) | None | Read (Shipping info) | Read |
| **Supplier Directory** | Full | None | Full (CRUD) | Read (Vendor info) | Read |
| **Sales Orders (Create/Edit)** | Full | Full | None | Read | Read |
| **Sales Orders (Ship/Fulfill)**| Full | None | None | Full (Dispatch) | None |
| **Purchase Orders (Create/Edit)**| Full | None | Full | Read | Read |
| **Purchase Orders (Receive)** | Full | None | None | Full (Receive Goods) | None |
| **Inventory Adjustments** | Full | None | None | Full | Read |
| **Invoices & Billing** | Full | Read | None | None | Full (CRUD) |
| **Executive Reports** | Full | Personal | Personal | Operations | Financial |

---

## 5. Non-Functional Requirements

- **Performance:** All API list endpoints must respond within < 200ms under standard operational loads (indexed queries, pagination default 20 items per page).
- **Security:** 
  - Passwords hashed with Django’s default PBKDF2 with SHA256.
  - JWT access tokens short-lived (15–60 min); refresh tokens 24–72 hours with rotation.
  - All endpoints enforce server-side RBAC and object-level permissions.
  - CORS strictly configured to trusted frontend domains (`http://localhost:5173` in development).
- **Data Integrity & Concurrency:** 
  - Stock updates (Receipts and Shipments) MUST run inside PostgreSQL atomic transactions (`@transaction.atomic`) with row-level locks (`select_for_update()`) to prevent race conditions or overselling.
- **Reliability:** PostgreSQL database enforces foreign key constraints, not-null constraints, and unique indices on critical keys (`SKU`, `username`, `email`).
- **Auditability:** Core transactions log timestamps (`created_at`, `updated_at`) and the ID of the acting employee.

---

## 6. Screens & Page Inventory (Frontend Architecture)

1. **Authentication:**
   - `/login`: Clean, branded login screen with error feedback and credentials entry.
2. **Main Application Shell:**
   - Persistent responsive sidebar displaying only authorized modules based on JWT `role`.
   - Top navigation bar showing current employee name, job title, role badge, and logout action.
3. **Dashboard:**
   - `/dashboard`: Role-tailored summary cards, recent activity feed, and low-stock warnings.
4. **Inventory & Products:**
   - `/inventory`: Product list table with search, SKU filter, low-stock badge, and "Add Product" modal/drawer.
   - `/inventory/:id`: Product detail view with stock movement history ledger.
5. **Sales (Quote-to-Cash):**
   - `/customers`: Customer list and creation modal.
   - `/sales-orders`: Sales order list with status filters (`DRAFT`, `CONFIRMED`, `SHIPPED`, `CANCELLED`).
   - `/sales-orders/new`: Order creation wizard/form with live price/total calculation and customer select.
   - `/sales-orders/:id`: Detailed order summary with status progression and action triggers (e.g., "Confirm Order", "Generate Invoice").
6. **Purchasing (Procure-to-Pay):**
   - `/suppliers`: Supplier list and creation modal.
   - `/purchase-orders`: Purchase order list with status filters.
   - `/purchase-orders/new`: PO builder with supplier select and SKU item lines.
   - `/purchase-orders/:id`: PO detail with action trigger (e.g., "Mark as Ordered").
7. **Warehouse Operations:**
   - `/warehouse/fulfillment`: Queue of confirmed Sales Orders awaiting picking and dispatch.
   - `/warehouse/receiving`: Queue of open Purchase Orders awaiting dock check-in and inventory receipt.
8. **Finance & Billing:**
   - `/finance/invoices`: Customer invoice ledger with payment status tracking.
   - `/finance/bills`: Vendor bill ledger with pay action.
9. **Settings & Administration:**
   - `/admin/users`: Employee directory, role assignment, and user activation toggle.

---

## 7. Loading, Empty & Error States

- **Loading States:** 
  - Skeleton screens for data tables and detail cards during API fetch.
  - Disabled buttons with spinner icons during form submission to prevent duplicate clicks.
- **Empty States:** 
  - Meaningful illustrated or icon-backed messages with an action call-to-action (e.g., "No Sales Orders found. Create your first order to get started.").
- **Error States:**
  - Form validation errors displayed directly under the offending input field.
  - Server errors (500) or network failures handled with dismissable toast notifications and retry prompts.
  - 403 Forbidden screens for unauthorized deep links.

---

## 8. MVP Scope, Out-of-Scope & Success Criteria

### 8.1 MVP Scope (Phase 1–4)
- User Authentication with 5 roles and JWT token rotation.
- Core master data CRUD: Products, Customers, Suppliers.
- Inventory ledger with atomic stock increments (PO receipt) and decrements (SO shipment).
- Complete lifecycle of Sales Orders (`DRAFT` -> `CONFIRMED` -> `SHIPPED`).
- Complete lifecycle of Purchase Orders (`DRAFT` -> `ORDERED` -> `RECEIVED`).
- Invoicing generation and payment status tracking.
- Role-specific dashboard views.

### 8.2 Out-of-Scope for MVP
- Multi-warehouse location routing and bin management (single warehouse assumed for MVP).
- Automated barcode/RFID scanner hardware integrations.
- Third-party shipping carrier APIs (FedEx, UPS, DHL automated label printing).
- Direct bank feed integrations (Plaid/Stripe ACH automatic reconciliation).
- Multi-currency conversion (single base currency assumed).

### 8.3 Success Criteria
- Zero stock discrepancies: Inventory numbers always reconcile with the sum of movements.
- Transaction safety: No race condition can drive stock below zero during concurrent order confirmations.
- End-to-end task completion: A non-technical user can take a product from purchase order to warehouse receipt, sell it via sales order, and issue an invoice in under 5 minutes without manual database intervention.

---

## 9. Assumptions & Decisions Requiring Approval

### 9.1 Assumptions
1. **Single Currency:** Transactions are in a single domestic currency (e.g., USD or INR).
2. **Standard Tax:** Tax calculation is simplified or handled at flat rates for the MVP.
3. **Single Warehouse Facility:** All inventory is stocked at one central location for initial rollout.

### 9.2 Decisions Requiring Approval
- [ ] **Inventory Negative Stock Policy:** Should the system strictly forbid negative stock under all circumstances, or allow Manager-approved backorders? *(Recommendation: Strictly forbid negative stock for MVP).*
- [ ] **Invoice PDF Generation:** Is in-browser HTML print styling sufficient for MVP invoices, or is automated backend PDF compilation (e.g., WeasyPrint / ReportLab) required immediately? *(Recommendation: In-browser HTML print for MVP).*
