# AI Coding Agent Guidelines & Rules (AGENTS.md) — BizFlow

**Document Status:** Approved Operational Standard  
**Target Agents:** Antigravity and automated software engineers working in `D:\BIZFLOW`  

---

## 1. Prime Directives & Operating Context

1. **Source of Truth Hierarchy:** When resolving implementation questions, strictly follow this hierarchy:
   - `PRD.md` (Product scope, user journeys, permissions)
   - `DESIGN.md` (Visual tokens, component behavior, UX patterns)
   - `ARCHITECTURE.md` (Stack boundaries, security boundaries, directory structures)
   - `DATABASE.md` (Schema definitions, constraints, transaction rules)
   - `API.md` (Endpoint contracts, request/response structures)
2. **Inspect Before Changing:** Always inspect existing code, files, models, and migrations before drafting changes. Never assume file state or guess dependencies.
3. **No Code Without Document Alignment:** Do not introduce unapproved models, fields, packages, or routes not documented in the architectural specifications.
4. **Minimal, Focused Changes:** Do not refactor unrelated working code. Keep PRs, diffs, and tool edits laser-focused on the specific assigned task.

---

## 2. Code Quality & Language Standards

### 2.1 Backend (Python & Django)
- **Formatting & Style:** PEP 8 compliance.
- **Model Design:**
  - Inherit from `apps.common.models.TimeStampedModel` for all operational models.
  - Always define explicit `db_table`, `verbose_name`, and `ordering`.
  - Always define `__str__` for every model.
- **Transactions & Concurrency:**
  - Wrap any logic altering stock quantities in `@transaction.atomic`.
  - Use `.select_for_update()` when checking and deducting inventory stock counts.
- **Query Discipline:**
  - Prevent N+1 queries by using `select_related()` for ForeignKey/OneToOne and `prefetch_related()` for ManyToMany/reverse relationships.
- **Error Handling:**
  - Raise `rest_framework.exceptions.ValidationError` for domain rule violations with clear error messages.
  - Never allow raw database integrity errors (500) to leak to the client.

### 2.2 Frontend (React & TypeScript / Modern JavaScript)
- **Component Design:**
  - Functional components with clean single-responsibility hooks.
  - Reusable components reside in `src/components/common/`.
- **Styling:**
  - Use Tailwind CSS classes adhering strictly to `DESIGN.md`.
  - Never write inline styles unless computing dynamic CSS transforms.
- **State & Data Fetching:**
  - Encapsulate API operations inside dedicated service files under `src/api/` (e.g., `inventoryApi.js`, `salesApi.js`).
  - Maintain centralized authentication state in `AuthContext`.
- **State Feedback:**
  - Every asynchronous data fetch must handle: Loading (Skeleton/Spinner), Error (Toast/Banner), and Empty (Empty State component).

---

## 3. Security, Secrets & Access Control

- **Never Commit Secrets:**
  - Never hardcode database passwords, JWT signing keys, or API tokens in code or Git.
  - Use `.env` locally (which must remain in `.gitignore`) and provide defaults only in `.env.example`.
- **Enforce RBAC Server-Side:**
  - Never trust client-side role filtering for data protection.
  - Every DRF view must declare `permission_classes` using the reusable permission classes in `apps.accounts.permissions`.
- **Client-Side Storage:**
  - Store sensitive auth tokens in memory or designated secure client storage.
  - Sanitize all user-rendered strings to prevent XSS.

---

## 4. Git & Workflow Discipline

- Verify tests or run smoke checks prior to completing any development phase.
- Keep commits descriptive and tied to the task (e.g., `feat(inventory): implement Product model and migrations`).
- If an ambiguous requirement or blocking issue occurs, halt and request clarification rather than guessing.
