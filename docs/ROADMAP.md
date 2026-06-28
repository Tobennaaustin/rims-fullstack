# RIMS — Build Roadmap & Status

This tracks the 8-phase plan from the Product Development Requirements against what is built.

## Status legend
✅ done · 🔄 in progress · ⬜ not started

---

## Phase 1 — Requirement Analysis ✅
SRS in `docs/01-requirements-analysis.md`: actors, functional/non-functional requirements, business rules (BR-1..BR-10), data requirements, user stories, acceptance criteria, traceability.

## Phase 2 — System Design ✅
`docs/02-system-design.md`: layered architecture, ER diagram (Mermaid), MongoDB collection design, REST API map, folder structures, UI architecture, RBAC permission matrix.

## Phase 3 — Data Layer ✅
All 9 PDR collections plus an inventory-movement ledger, as Mongoose models with validation, indexes and relationships:
`User · Product · Inventory · InventoryMovement · Supplier · Customer · Sale · SaleItem · Purchase · ActivityLog`.

## Phase 4 — Backend Foundation ✅
Environment loader (fail-fast), DB connection, constants/roles + permission matrix, shared HTTP envelope, error hierarchy + global handler, logger, async handler, pagination, JWT + bcrypt utils, auth/rbac/validate/rateLimit/error/notFound middleware, audit-log service, idempotent seed.

## Phase 5 — Backend Modules ✅
Each module = `validation · repository · service · controller · routes`.

| Module | Highlights |
|---|---|
| Auth ✅ | login, 5-attempt lockout, rotating refresh tokens (hashed), logout, me, change/forgot/reset password |
| Users ✅ | CRUD, pagination/search/filter, soft-delete (BR-9), self-deactivation guard |
| Products ✅ | CRUD, atomic inventory-row seeding + opening-stock ledger, categories, soft-delete |
| Inventory ✅ | atomic stock-in & adjust (no-negative guard), low-stock view, movement history |
| Suppliers ✅ | CRUD, search, soft-delete |
| Customers ✅ | CRUD, **purchase history** (FR-CUST-5) |
| Sales / POS ✅ | transactional sale: atomic stock deduction, oversell + underpayment rejection, VAT, receipt-no, **PDF receipt** |
| Dashboard ✅ | KPI summary, counts, recent sales, top products, sales trend |

## Phase 6 — Reporting ✅
Sales (day/week/month), top products, inventory valuation, low-stock, supplier, customer reports — each available as **JSON / PDF (PDFKit) / Excel (ExcelJS)** via a `?format=` switch.

## Phase 7 — Testing ✅ (backend)
- Unit (run anywhere): money/VAT, RBAC matrix, password hashing, JWT — **14 passing**.
- Integration (need MongoDB binary): POS atomicity, oversell rollback, underpayment, negative-stock guard, auth + RBAC over HTTP.
- Quality gates verified: strict `tsc --noEmit` = 0 errors; boot/routing smoke test passes.

## Phase 8 — Deployment ✅ (docs)
`docs/03-deployment.md`: Atlas + Render + Vercel walkthrough, full env-var table, security checklist, post-deploy smoke test.

---

## Frontend (React 19 SPA) ✅

Stack: React 19 · Vite · TypeScript (strict) · TailwindCSS · React Router 7 · TanStack Query · React Hook Form + Zod · Recharts · react-icons (no emojis).

| Area | Scope | Status |
|---|---|---|
| App shell | Vite config, Tailwind tokens, router, providers, fonts | ✅ |
| API client | axios instance, token storage, single-flight refresh interceptor, typed endpoints | ✅ |
| Auth | login page, protected routes, role-aware nav, auth context, restore-on-reload | ✅ |
| Dashboard | KPI cards, 14-day sales-trend area chart, top sellers, recent sales, low-stock | ✅ |
| Products | table, create/edit forms, search, soft-delete | ✅ |
| Inventory | stock list, stock-in/adjust dialogs, movement history, low-stock filter | ✅ |
| Suppliers | table + form modal + deactivate | ✅ |
| Customers | table + form + purchase-history modal | ✅ |
| POS | product picker, cart, customer attach, payment, completion + receipt | ✅ |
| Sales | filterable history, detail modal with line items, receipt open | ✅ |
| Reports | type tabs, filters, live preview, PDF/Excel download | ✅ |
| Users | admin-only CRUD, role + status management | ✅ |
| UX states | loading / empty / error everywhere, responsive, keyboard focus, reduced motion | ✅ |
| Build | strict `tsc -b` = 0 errors; `vite build` succeeds; routes code-split | ✅ |

---

## How to extend a backend module (reference)
1. `validation.ts` — Zod DTOs (body/query/params).
2. `repository.ts` — the only layer that touches the model.
3. `service.ts` — business rules, audit logging, pagination via `getPagination`/`buildMeta`.
4. `controller.ts` — `asyncHandler` + `ApiResponse`.
5. `routes.ts` — `authenticate` → `authorize(Permission.X)` → `validate(schema, part)`.
6. Mount in `routes/index.ts`; add any new permission to `constants/roles.ts`.
7. `npm run typecheck` then add tests.
