# BizFlow — Technical Interview Defense & Mastery Guide

This guide contains the exact technical questions, architectural reasoning, and trade-offs to master when presenting BizFlow in a senior software engineering interview.

---

## 1. High-Level Architecture & System Design

### Q1: "Walk me through the high-level architecture of BizFlow."
**Your Answer:**
> *"BizFlow is an integrated B2B CRM and ERP platform built as a modular monolith. The frontend is a React SPA powered by Vite, communicating via stateless REST APIs and JWT authentication with a Python/Django REST Framework backend.  
> The backend is split into domain-driven apps: `accounts`, `crm`, `inventory`, `purchasing`, `sales`, and `billing`.  
> Rather than letting views manipulate database tables directly, we use a strict **Service Layer pattern** where multi-table business mutations (like Lead Conversion, Order Reservation, Inbound Receiving, and Dispatch) are wrapped in `@transaction.atomic` blocks against PostgreSQL 18. This ensures ACID compliance and guarantees that our financial and inventory ledgers are impossible to corrupt through partial failures."*

---

## 2. Database Design & Concurrency Protection

### Q2: "How did you prevent race conditions when multiple sales reps sell the same limited stock simultaneously?"
**Your Answer:**
> *"In a high-volume warehouse, two reps trying to confirm orders for the last 10 units at the same millisecond could cause a classic 'lost update' race condition.  
> In BizFlow, we solve this inside our `SalesService.confirm_sales_order` transaction:
> 1. We query `product_inventory` using `select_for_update()`, which issues row-level write locks in PostgreSQL.
> 2. To prevent database deadlocks between concurrent orders containing overlapping products, we explicitly sort the `product_id`s in ascending order before acquiring locks.
> 3. Inside the lock, we compute `quantity_available = quantity_on_hand - quantity_reserved`. If available stock is insufficient, we abort and raise a validation conflict before any mutation occurs.
> 4. If stock is sufficient, we increment `quantity_reserved` and commit. The second transaction waits for the lock, reads the updated reservation counter, and safely fails with a 400 Bad Request instead of overselling."*

### Q3: "Why did you separate `products` and `product_inventory` into a 1:1 relationship instead of a single table?"
**Your Answer:**
> *"Separation of Concerns and lock isolation. `products` represents static commercial catalog data (SKU, title, category, descriptions). These records are read frequently by sales reps browsing the catalog.  
> `product_inventory` holds high-frequency mutable counters (`quantity_on_hand`, `quantity_reserved`). If both lived in a single table, locking the row during a stock reservation would block read queries on catalog information. By isolating stock counters into a 1:1 table, we minimize row lock contention."*

### Q4: "Why is `stock_movements` modeled as an append-only ledger?"
**Your Answer:**
> *"In enterprise ERPs, silently updating a stock counter without an audit trail is a compliance and debugging disaster. Our `stock_movements` table is strictly append-only: every time physical or reserved stock changes—whether via a Goods Receipt Note (GRN), an order reservation hold, a customer shipment dispatch, or a manual count adjustment—an immutable record is permanently inserted with the signed delta, timestamp, reference document ID, and the authenticated user who authorized it."*

---

## 3. Financial & Accounting Precision

### Q5: "Why did you avoid `FLOAT` or `DOUBLE` for monetary values?"
**Your Answer:**
> *"IEEE 754 floating-point types in programming languages and databases cannot accurately represent base-10 fractions, leading to binary rounding drift (e.g. `0.1 + 0.2 = 0.30000000000000004`). In a billing system where customers pay partial invoice installments, floating-point drift would cause an invoice of $1,000 paid with $333.33 and $666.67 to never equal 0.  
> In BizFlow, every price, tax, and payment is strictly modeled using PostgreSQL's `NUMERIC(12, 2)` and Python's `Decimal` class, guaranteeing exact fractional arithmetic to the cent."*

---

## 4. End-to-End Business Workflow (Lead-to-Cash & Procure-to-Pay)

### Q6: "Can you trace the lifecycle of a transaction from marketing prospect to financial cash settlement?"
**Your Answer:**
> *"Yes. BizFlow unifies the entire Lead-to-Cash lifecycle across four modules:
> 1. **CRM**: A prospect inquiry enters as a `Lead`. When qualified, `LeadService.convert_lead` runs an atomic transaction that creates a B2B `Customer` account, creates a primary `Contact`, optionally spawns an initial `Opportunity` deal, and marks the lead `CONVERTED`.
> 2. **Sales**: The customer places an order. When confirmed, `SalesService.confirm_sales_order` locks inventory and increments `quantity_reserved`.
> 3. **Fulfillment**: When the warehouse dispatches the freight, `SalesService.dispatch_shipment` atomically decrements `quantity_on_hand`, releases `quantity_reserved`, records a `SHIPMENT_OUT` ledger entry, and marks the order `SHIPPED`.
> 4. **Finance**: `BillingService.generate_invoice` issues a commercial invoice. When customer payments arrive (wire, check, card), `BillingService.record_payment` validates that installments do not exceed the remaining balance, updates `amount_paid`, and transitions the invoice from `PARTIALLY_PAID` to `PAID`."*
