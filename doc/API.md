# API Specification (API.md) — BizFlow

**Document Status:** Approved Base / Single Source of Truth for Internal & External APIs  
**Base URL:** `/api/`  
**Authentication Scheme:** `Authorization: Bearer <access_token>`  
**Data Format:** JSON (`application/json`)  

---

## 1. Global Conventions & Standards

### 1.1 Standard Error Response Structure
```json
{
  "error": {
    "code": "VALIDATION_ERROR | NOT_FOUND | FORBIDDEN | UNAUTHORIZED | CONFLICT",
    "message": "Human readable summary of failure.",
    "details": {
      "field_name": ["Specific validation error string."]
    }
  }
}
```

### 1.2 Pagination Standard (List Endpoints)
Endpoints returning collections support query parameters:
`GET /api/<resource>/?page=1&page_size=20&search=<term>`
```json
{
  "count": 142,
  "next": "/api/<resource>/?page=2",
  "previous": null,
  "results": []
}
```

---

## 2. Authentication Endpoints (`/api/auth/`)

### 2.1 User Login
- **Endpoint:** `POST /api/auth/login/`
- **Auth Required:** No (Public)
- **Request Body:**
  ```json
  {
    "username": "sales_rep",
    "password": "Password123!"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "access": "eyJhbGciOiJIUzI1Ni...",
    "refresh": "eyJhbGciOiJIUzI1Ni...",
    "user": {
      "id": 2,
      "username": "sales_rep",
      "email": "sales@bizflow.local",
      "first_name": "Sam",
      "last_name": "Sales",
      "role": "SALES_REP"
    }
  }
  ```

### 2.2 Token Refresh
- **Endpoint:** `POST /api/auth/refresh/`
- **Auth Required:** No
- **Request Body:** `{"refresh": "eyJhbGciOi..."}`
- **Success Response (200 OK):** `{"access": "eyJhbGciOi..."}`

### 2.3 Current Authenticated User Profile
- **Endpoint:** `GET /api/auth/me/`
- **Auth Required:** Yes (Bearer JWT)
- **Success Response (200 OK):**
  ```json
  {
    "id": 2,
    "username": "sales_rep",
    "email": "sales@bizflow.local",
    "first_name": "Sam",
    "last_name": "Sales",
    "role": "SALES_REP",
    "employee_profile": {
      "department": "Commercial Sales",
      "job_title": "Senior Sales Associate",
      "phone_number": "+1-555-0199"
    }
  }
  ```

---

## 3. Product & Inventory Endpoints (`/api/inventory/`)

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/inventory/products/` | All Authenticated | Paginated catalog search by SKU/name; includes `current_stock`. |
| `POST` | `/api/inventory/products/` | `ADMIN`, `PURCHASING_OFFICER` | Create product SKU and initial thresholds. |
| `GET` | `/api/inventory/products/{id}/` | All Authenticated | Single product details. |
| `PUT/PATCH` | `/api/inventory/products/{id}/` | `ADMIN`, `PURCHASING_OFFICER` | Update product details/prices. |
| `GET` | `/api/inventory/products/{id}/movements/` | `ADMIN`, `WAREHOUSE_MANAGER`, `FINANCE` | Historical stock movements ledger for SKU. |
| `POST` | `/api/inventory/adjustments/` | `ADMIN`, `WAREHOUSE_MANAGER` | Manual stock count write-up/write-down. |

---

## 4. Sales & Customer Endpoints (`/api/sales/`)

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sales/customers/` | All Authenticated | List all customers with search. |
| `POST` | `/api/sales/customers/` | `ADMIN`, `SALES_REP` | Register new customer. |
| `GET` | `/api/sales/orders/` | All Authenticated | List sales orders (filterable by status: `DRAFT`, `CONFIRMED`, `SHIPPED`). |
| `POST` | `/api/sales/orders/` | `ADMIN`, `SALES_REP` | Create new Sales Order with nested line items. |
| `GET` | `/api/sales/orders/{id}/` | All Authenticated | Order detail with items and status history. |
| `POST` | `/api/sales/orders/{id}/confirm/` | `ADMIN`, `SALES_REP` | Moves status `DRAFT` -> `CONFIRMED` (checks stock). |
| `POST` | `/api/sales/orders/{id}/ship/` | `ADMIN`, `WAREHOUSE_MANAGER` | Dispatches order (`SHIPPED`), atomically decrements stock. |

---

## 5. Purchasing & Supplier Endpoints (`/api/purchasing/`)

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/purchasing/suppliers/` | All Authenticated | List suppliers directory. |
| `POST` | `/api/purchasing/suppliers/` | `ADMIN`, `PURCHASING_OFFICER` | Create supplier profile. |
| `GET` | `/api/purchasing/orders/` | All Authenticated | List purchase orders. |
| `POST` | `/api/purchasing/orders/` | `ADMIN`, `PURCHASING_OFFICER` | Create Purchase Order with nested item lines. |
| `POST` | `/api/purchasing/orders/{id}/order/` | `ADMIN`, `PURCHASING_OFFICER` | Submits PO to supplier (`DRAFT` -> `ORDERED`). |
| `POST` | `/api/purchasing/orders/{id}/receive/` | `ADMIN`, `WAREHOUSE_MANAGER` | Receives stock at dock (`RECEIVED`), atomically increments stock. |

---

## 6. Finance & Invoicing Endpoints (`/api/finance/`)

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/finance/invoices/` | `ADMIN`, `FINANCE`, `SALES_REP` | List invoices and payment statuses. |
| `POST` | `/api/finance/invoices/generate-from-order/{order_id}/` | `ADMIN`, `FINANCE` | Automatically generates invoice from confirmed/shipped order. |
| `POST` | `/api/finance/invoices/{id}/pay/` | `ADMIN`, `FINANCE` | Records payment and transitions invoice to `PAID`. |

---

## 7. Metrics & Dashboard Endpoints (`/api/dashboard/`)

- **Endpoint:** `GET /api/dashboard/summary/`
- **Auth Required:** Yes (Role-tailored response)
- **Response Structure (Dynamic by Role):**
  - **Warehouse Manager:** Returns count of orders awaiting dispatch, POs awaiting receipt, and active low-stock alerts.
  - **Sales Rep:** Returns personal active orders count, sales pipeline revenue.
  - **Purchasing:** Returns open PO counts, vendor lead-time metrics.
  - **Finance:** Returns total unpaid receivables, completed sales order totals.
  - **Admin:** Returns aggregate operational health across all metrics.
