# Design System & UX Specification (DESIGN.md) — BizFlow

**Document Status:** Approved Base / Single Source of Truth for Visual & UX  
**Application Type:** Production Operations & ERP Web Application  
**Primary Device:** Desktop / Tablet First (Responsive down to Mobile for quick lookups)

---

## 1. Visual Direction & Design Principles

### 1.1 Design Principles
1. **High Information Density with Clarity:** Operations staff (warehouse, finance, sales) process hundreds of data points daily. The UI prioritizes compact, legible data tables and clear visual hierarchy over excessive white space and marketing fluff.
2. **Context-Rich States:** Every status change (orders, stock, payments) has an unmistakable semantic color and badge representation.
3. **Speed & Keyboard Efficiency:** Forms and tabular entries must support rapid data entry (tab key navigation, clear focus rings, auto-formatting numbers).
4. **Resilient Feedback:** Every server mutation provides instant optimistic or deterministic feedback with non-blocking toasts, inline field validation, and explicit loading spinners.

---

## 2. Color Palette & Semantic System

### 2.1 Core Neutral Palette (Tailwind / CSS Variables)
- **Background App:** `#0F172A` (Dark slate canvas for shell) / Light mode content area `#F8FAFC` (Slate-50)
- **Card / Surface:** `#FFFFFF` (White) / Border: `#E2E8F0` (Slate-200)
- **Primary Text:** `#0F172A` (Slate-900)
- **Secondary Text:** `#64748B` (Slate-500)
- **Muted / Disabled:** `#94A3B8` (Slate-400)
- **Border Default:** `#E2E8F0` (Slate-200)
- **Border Focus:** `#2563EB` (Blue-600) with `ring-2 ring-blue-100`

### 2.2 Brand & Functional Accent Colors
- **Brand Primary:** `#1E40AF` (Deep Blue 800) / Hover: `#1D4ED8` (Blue 700)
- **Brand Light / Accent:** `#3B82F6` (Blue 500)
- **Surface Accent:** `#EFF6FF` (Blue 50)

### 2.3 Semantic Status Indicators (Badges & Alerts)

| Status | Foreground | Background | Usage Example |
| :--- | :--- | :--- | :--- |
| **Success** | `#166534` (Green-800) | `#DCFCE7` (Green-100) | Order `SHIPPED`, PO `RECEIVED`, Invoice `PAID` |
| **Warning** | `#9A3412` (Amber-800) | `#FEF3C7` (Amber-100) | `LOW_STOCK` Alert, PO `ORDERED`, Invoice `PENDING` |
| **Info / Active** | `#1E40AF` (Blue-800) | `#DBEAFE` (Blue-100) | Order `CONFIRMED`, Item `IN_TRANSIT` |
| **Draft / Neutral** | `#334155` (Slate-700) | `#F1F5F9` (Slate-100) | Order `DRAFT`, PO `DRAFT` |
| **Danger / Error** | `#991B1B` (Red-800) | `#FEE2E2` (Red-100) | Order `CANCELLED`, Stock `OUT_OF_STOCK`, Payment `OVERDUE` |

---

## 3. Typography System

**Typeface:** `Inter`, system font stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`).  
**Monospace Stack:** `JetBrains Mono`, `Fira Code`, `monospace` (used for SKUs, Order IDs, and Currency amounts).

| Scale | Font Size | Line Height | Weight | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display** | 24px (1.5rem) | 32px | 700 (Bold) | Dashboard main titles, executive KPIs |
| **Heading 1** | 20px (1.25rem) | 28px | 600 (Semibold) | Page titles (e.g., "Sales Orders") |
| **Heading 2** | 16px (1.0rem) | 24px | 600 (Semibold) | Section headers, card titles |
| **Body (Default)** | 14px (0.875rem) | 20px | 400 (Regular) | Table data, form labels, general text |
| **Body Medium** | 14px (0.875rem) | 20px | 500 (Medium) | Navigation links, table headers, buttons |
| **Caption / Small** | 12px (0.75rem) | 16px | 400 / 500 | Badges, timestamps, helper text |
| **Mono / Numeric** | 13px / 14px | 20px | 500 (Medium) | SKU codes (`PRD-001`), Order # (`SO-10023`), Amounts (`$1,420.50`) |

---

## 4. Spacing, Grid & Layout System

### 4.1 Spacing Scale (4px Base Unit)
- `4px` (`space-1`): Badge padding, tight inline gaps.
- `8px` (`space-2`): Input padding, button icon gaps, table cell vertical padding.
- `12px` (`space-3`): Card internal padding (compact), form element spacing.
- `16px` (`space-4`): Default container padding, standard grid gap.
- `24px` (`space-6`): Section separation, modal interior padding.
- `32px` (`space-8`): Page top header margin.

### 4.2 Application Layout Shell
```
+-------------------------------------------------------------------------+
| Top Bar (Height: 56px, Logo, Search, Role Badge, User Avatar, Logout)   |
+--------------+----------------------------------------------------------+
| Sidebar      | Main Content Canvas (min-h-screen, bg-slate-50, p-6)     |
| (Width:240px | +------------------------------------------------------+ |
|  collapsible | | Page Header (Title, Subtitle, Primary CTA Button)    | |
|  bg-slate-900| +------------------------------------------------------+ |
|  text-white) | | Metric / KPI Cards Row (Grid: 1 to 4 columns)        | |
|              | +------------------------------------------------------+ |
|              | | Data Table or Form Container (White Card, Shadow-sm) | |
|              | +------------------------------------------------------+ |
+--------------+----------------------------------------------------------+
```

---

## 5. Reusable Component Specifications

### 5.1 Buttons
- **Primary:** `bg-blue-700 text-white hover:bg-blue-800 font-medium px-4 py-2 rounded-md shadow-sm transition`
- **Secondary / Outline:** `border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 px-4 py-2 rounded-md`
- **Destructive:** `bg-red-600 text-white hover:bg-red-700 px-4 py-2 rounded-md`
- **Disabled State:** `opacity-50 cursor-not-allowed pointer-events-none`
- **Loading State:** Button text replaced or accompanied by a spinning SVG icon (`animate-spin`), button disabled.

### 5.2 Form Inputs & Selects
- Height: `38px` (`py-2 px-3 text-sm rounded-md border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500`)
- **Error State:** Border becomes `#EF4444` (Red-500), ring `#FCA5A5`, with error message text in 12px red below.
- **Select Dropdowns:** Standardized native styling or accessible combobox for SKU / Customer lookup.

### 5.3 Data Tables
- **Header:** Sticky `bg-slate-50 text-slate-600 uppercase text-xs font-semibold px-4 py-3 border-b border-slate-200 text-left`
- **Row:** `bg-white hover:bg-slate-50 transition border-b border-slate-100 text-sm text-slate-800`
- **Cell Padding:** `px-4 py-3`
- **Numbers/Currency:** Right-aligned with tabular numbers font configuration (`font-mono`).

### 5.4 Badges / Status Pills
- Compact rounded pill: `px-2.5 py-0.5 rounded-full text-xs font-medium inline-flex items-center gap-1`

### 5.5 Modal Dialogs & Drawers
- Backdrop: `bg-slate-900/50 backdrop-blur-sm z-50`
- Modal Card: Centered, `max-w-lg` to `max-w-2xl`, rounded-lg, shadow-xl, with explicit close button (`X`) and Esc-key dismissal.

---

## 6. State Manifest (Loading, Empty, Error)

### 6.1 Loading States
- **Data Tables:** Pulse skeleton rows (gray animated bars matching table column widths) instead of blank screens.
- **Detail Views:** Skeleton bounding boxes matching card layouts.

### 6.2 Empty States
- Data tables with 0 rows display a centered container:
  - Icon: 48px muted outline icon (e.g., empty box or file document).
  - Title: "No records found"
  - Subtitle: Helpful guidance (e.g., "Get started by generating your first sales order.").
  - Action: Primary button triggering the creation modal.

### 6.3 Error States
- **Page Level:** Friendly error card with "Something went wrong", the error code (404/500), and a "Reload Page" button.
- **Form Level:** Clear validation hints at field level; summary toast for server-level rejections.

---

## 7. Responsive Behavior

- **Desktop (>= 1024px):** Full persistent sidebar, multi-column KPI cards (4 columns), rich data tables with all columns visible.
- **Tablet (768px - 1023px):** Sidebar collapses to icon rail or hamburger drawer. KPI cards wrap to 2 columns. Tables gain horizontal scrolling.
- **Mobile (< 768px):** Sidebar converts to off-canvas slide-out sheet. Critical actions float at top. Tables scroll smoothly horizontally with sticky left-most column (e.g., SKU or Order ID).

---

## 8. Accessibility Requirements (WCAG 2.1 AA)

- **Color Contrast:** All body text meets minimum contrast ratio of `4.5:1` against white/slate backgrounds.
- **Focus Indicators:** Visible blue focus ring (`outline-none ring-2 ring-blue-500`) on all interactive buttons, links, and form controls.
- **ARIA Attributes:** Modals use `aria-modal="true" role="dialog"`, buttons include accessible names, and icon-only buttons include `aria-label`.
- **Keyboard Navigation:** Full Tab/Shift+Tab navigation through all forms and data actions without keyboard trapping.
