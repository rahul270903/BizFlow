# System Architecture Specification (ARCHITECTURE.md) — BizFlow

**Document Status:** Approved Base / Single Source of Truth for Architecture  
**Architectural Style:** Decoupled Monolithic Backend (Django REST Framework) + Single Page Application Frontend (React Vite)  
**Security Model:** Role-Based Access Control (RBAC) via Stateless Bearer JWTs  

---

## 1. Recommended Tech Stack & Architectural Reasoning

### 1.1 Backend
- **Framework:** **Django 5.2 + Django REST Framework (DRF)**
  - *Reasoning:* Django provides an industrial-grade ORM, robust transactional semantics (`transaction.atomic`), built-in migration management, password hashing, and security middleware. DRF provides standardized serialization, pagination, and RBAC permission classes.
- **Authentication Engine:** **`djangorestframework-simplejwt`**
  - *Reasoning:* High performance, stateless JSON Web Tokens (JWT) allowing clean separation between React SPA and API. Decouples session management from server memory.
- **Database Engine & Driver:** **PostgreSQL 18.1 with `psycopg 3`**
  - *Reasoning:* High concurrency handling, physical relational integrity (foreign keys, cascading rules, unique indices), and row-level locking (`select_for_update()`) needed for inventory race conditions.
- **Environment Management:** **`python-dotenv`**
  - *Reasoning:* 12-factor application design, zero hardcoded credentials, clean `.env.example` templates.

### 1.2 Frontend
- **Runtime & Tooling:** **React 18 / 19 + Vite + TypeScript / Modern ES**
  - *Reasoning:* Fast compilation, instant HMR, lightweight bundle size, and mature component ecosystem.
- **Styling:** **Tailwind CSS**
  - *Reasoning:* Strict adherence to design tokens defined in `DESIGN.md`, no runtime CSS-in-JS overhead, predictable design constraints.
- **HTTP Client:** **Axios**
  - *Reasoning:* Interceptor support for automatic `Authorization: Bearer <token>` injection, unified 401 handling, and automatic token refresh handshake.
- **Routing:** **React Router v6 / v7**
  - *Reasoning:* Declarative route configuration with protected layout wrappers enforcing role checks.
- **Icons:** **Lucide React**
  - *Reasoning:* Lightweight, consistent 24px icon set for enterprise UI.

---

## 2. System Architecture & High-Level Data Flow

```
+-------------------------------------------------------------------------+
|                              CLIENT TIER                                |
|   React SPA (Vite) running at http://localhost:5173                     |
|                                                                         |
|   +-------------------+    +-------------------+    +-----------------+ |
|   |   AuthContext     |    |   Axios Client    |    |  Role Route     | |
|   | (User Claims, JWT)|    | (JWT Interceptor) |    |  Guards (RBAC)  | |
|   +-------------------+    +-------------------+    +-----------------+ |
+---------------------------------------|---------------------------------+
                                        | HTTP REST (JSON)
                                        | CORS Protected
                                        v
+-------------------------------------------------------------------------+
|                             API GATEWAY TIER                            |
|   Django REST Framework at http://localhost:8000                        |
|                                                                         |
|   - CORS Middleware (django-cors-headers)                               |
|   - Authentication Middleware (SimpleJWT Bearer Token Validation)       |
|   - Custom DRF RBAC Permissions (IsAdmin, IsSalesRep, etc.)             |
+---------------------------------------|---------------------------------+
                                        |
                   +--------------------+--------------------+
                   |                                         |
                   v                                         v
+------------------------------------+   +------------------------------------+
|       Core Business Apps           |   |       Core Operations Apps         |
|   - accounts (User, Profile, Auth) |   |   - inventory (Products, Movement) |
|   - common (Base Models)           |   |   - sales (Customers, Orders)      |
|                                    |   |   - purchasing (Suppliers, POs)    |
|                                    |   |   - finance (Invoices, Bills)      |
+------------------------------------+   +------------------------------------+
                                        |
                                        v
+-------------------------------------------------------------------------+
|                            PERSISTENCE TIER                             |
|   PostgreSQL 18.1 Database (`bizflow`)                                   |
|   - Strict Foreign Key Constraints                                      |
|   - Atomic Transactions & Row Locks (`select_for_update`)               |
+-------------------------------------------------------------------------+
```

---

## 3. Directory & Folder Structure

```
D:\BIZFLOW/
├── .gitignore
├── PRD.md
├── DESIGN.md
├── ARCHITECTURE.md
├── DATABASE.md
├── API.md
├── AGENTS.md
├── backend/
│   ├── .env
│   ├── .env.example
│   ├── manage.py
│   ├── requirements.txt
│   ├── venv/
│   ├── config/
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   └── apps/
│       ├── common/               # Shared base models and helpers
│       │   ├── models.py         # TimeStampedModel
│       ├── accounts/             # Identity & RBAC
│       │   ├── models.py         # User, EmployeeProfile
│       │   ├── serializers.py    # JWT & User serializers
│       │   ├── permissions.py    # Reusable RBAC classes
│       │   ├── views.py
│       │   ├── urls.py
│       │   └── management/
│       ├── inventory/            # Product catalog & stock ledger
│       │   ├── models.py         # Product, StockMovement
│       │   ├── serializers.py
│       │   ├── views.py
│       │   └── urls.py
│       ├── sales/                # Customers & Sales Orders
│       │   ├── models.py         # Customer, SalesOrder, SalesOrderItem
│       │   ├── serializers.py
│       │   ├── views.py
│       │   └── urls.py
│       ├── purchasing/           # Suppliers & Purchase Orders
│       │   ├── models.py         # Supplier, PurchaseOrder, PurchaseOrderItem
│       │   ├── serializers.py
│       │   ├── views.py
│       │   └── urls.py
│       └── finance/              # Invoices & Bills
│           ├── models.py         # Invoice, InvoiceItem, Payment
│           ├── serializers.py
│           ├── views.py
│           └── urls.py
└── frontend/                     # React Vite Single Page App
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    └── src/
        ├── api/                  # Axios instance & API service modules
        ├── assets/
        ├── components/           # Reusable UI (Table, Modal, Badge, Button)
        ├── context/              # AuthContext & State management
        ├── hooks/                # Custom React hooks (useAuth, useFetch)
        ├── layouts/              # AppLayout (Sidebar, TopBar) & AuthLayout
        ├── pages/                # Screen views (Dashboard, Inventory, etc.)
        ├── routes/               # ProtectedRoute & AppRoutes definition
        └── types/                # TypeScript interfaces or prop models
```

---

## 4. Authentication & Authorization Architecture

1. **Token Generation:** Client sends credentials to `POST /api/auth/login/`. SimpleJWT issues an access token (lifetime: 60 mins) and refresh token (lifetime: 24 hours).
2. **Token Ingestion:** The access token is stored in memory / client state. Refresh token is held in secure client storage to handle silent token rotation via `POST /api/auth/refresh/`.
3. **Server-Side RBAC Enforcement:**
   - Every protected view in DRF applies `permission_classes = [IsAuthenticated, <RolePermission>]`.
   - Permissions check `request.user.role` against authorized choices:
     - `ADMIN`: Unrestricted system access.
     - `SALES_REP`: Sales and Customer read/write.
     - `PURCHASING_OFFICER`: Supplier and Purchase Order read/write.
     - `WAREHOUSE_MANAGER`: Stock adjustment, PO goods receipt, SO shipping dispatch.
     - `FINANCE`: Invoice and Bill generation, payment reconciliation.

---

## 5. Concurrency & Inventory Atomic Transactions

To prevent overselling and data corruption during concurrent operations:
```python
# Standardized Transaction Pattern for Stock Adjustments
from django.db import transaction

@transaction.atomic
def ship_sales_order(sales_order):
    # Lock affected product rows to avoid race conditions
    for item in sales_order.items.select_related('product'):
        product = Product.objects.select_for_update().get(id=item.product.id)
        if product.current_stock < item.quantity:
            raise ValidationError(f"Insufficient stock for {product.name}")
        
        product.current_stock -= item.quantity
        product.save()
        
        StockMovement.objects.create(
            product=product,
            quantity=-item.quantity,
            movement_type='OUTBOUND',
            reference_order=sales_order.order_number,
            created_by=user
        )
    
    sales_order.status = 'SHIPPED'
    sales_order.save()
```

---

## 6. Environment Configuration & Security Boundaries

### 6.1 Backend (`backend/.env`)
- `DJANGO_SECRET_KEY`: High-entropy cryptographic key.
- `DEBUG`: `True` in local development; strictly `False` in production.
- `ALLOWED_HOSTS`: Explicit array of domain names.
- `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`: Credentials to PostgreSQL.
- `CORS_ALLOWED_ORIGINS`: Allowed client origins (`http://localhost:5173`).

### 6.2 Frontend (`frontend/.env`)
- `VITE_API_BASE_URL`: Base target endpoint (`http://localhost:8000/api`).

---

## 7. Testing & Quality Assurance Architecture

- **Backend Unit & Integration Tests:** Django test runner / `pytest-django` validating:
  - User model & JWT claim generation.
  - Role-based view protection (verifying 403 on forbidden roles).
  - Transaction atomicity & stock deduction rollback tests.
- **Frontend Verification:** Component testing and manual API integration verification against real endpoints.
