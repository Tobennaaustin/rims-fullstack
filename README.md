# Restaurant Information Management System (RIMS)

A web-based system that automates the operations of a small restaurant business — sales (POS), inventory, products, suppliers, customers, reporting, and role-based access — replacing manual, paper-based record keeping.

> Built per the **Product Development Requirements (PDR)**, which is the implementation authority over the Chapter 1–5 project documentation. The documentation's PHP/MySQL/LAN stack is superseded by the modern MERN/TypeScript stack below; the project's objectives are fully preserved.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, TailwindCSS (custom UI kit), React Router 7, TanStack Query, React Hook Form, Zod, Recharts, react-icons |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB Atlas, Mongoose ODM |
| Auth | JWT access + rotating refresh tokens, bcrypt, RBAC |
| Reporting | PDFKit (PDF), ExcelJS (Excel) |
| Deploy | Vercel (frontend), Render (backend), MongoDB Atlas (db) |

## Architecture

Clean Architecture with SOLID, Repository + Service + MVC patterns. The request path per module is:

```
Route → Middleware (auth · rbac · validate · rateLimit) → Controller → Service → Repository → Model
```

See `docs/02-system-design.md` for the full architecture, ER diagram, API map, and permission matrix.

## Documentation

| Doc | Contents |
|---|---|
| `docs/01-requirements-analysis.md` | Phase 1 — Requirement analysis & SRS: actors, FR/NFR, use cases, business rules, data requirements, user stories, acceptance criteria, traceability. |
| `docs/02-system-design.md` | Phase 2 — Architecture, ER diagram (Mermaid), MongoDB design, API architecture, folder/route structure, UI architecture, permission matrix. |
| `docs/ROADMAP.md` | Build status and the exact remaining work, module by module. |

## Backend — Getting Started

```bash
cd server
cp .env.example .env          # fill in MONGODB_URI + JWT secrets
npm install
npm run seed                  # creates default users + sample catalogue
npm run dev                   # http://localhost:5000/api/v1/health
```

**Default seeded logins** (password `Password123`):

| Username | Role |
|---|---|
| `admin` | Administrator |
| `sales` | Sales Clerk |
| `stock` | Inventory Clerk |

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Hot-reload dev server (tsx) |
| `npm run build` | Compile to `dist/` |
| `npm start` | Run compiled server |
| `npm run typecheck` | Strict type check, zero-error gate |
| `npm run seed` | Seed database |
| `npm test` | Jest test suite |

## Build status

- ✅ Phase 1 — Requirement Analysis & SRS
- ✅ Phase 2 — System Design (architecture, ER, API, permission matrix)
- ✅ Phase 3 — All 9 PDR collections modelled (+ inventory-movement ledger) with validation, indexes, relationships
- ✅ Phase 4 — Backend foundation: config, security infra, RBAC, error handling, audit logging, seed data
- ✅ **Backend modules (complete):** Auth · Users · Products · Inventory · Suppliers · Customers · Sales (POS) · Reporting · Dashboard
- ✅ Phase 6 — Reporting: sales (day/week/month), top products, inventory valuation, low-stock, supplier, customer — each exportable to **PDF (PDFKit)** and **Excel (ExcelJS)**; POS receipt PDF
- ✅ Phase 7 — Tests: 14 unit tests passing (money/VAT, RBAC matrix, password + JWT) and DB-backed integration tests (POS atomicity, oversell rollback, underpayment, negative-stock guard, auth + RBAC over HTTP)
- ✅ Verified: strict `tsc --noEmit` passes (0 errors); boot/routing smoke test passes across all 9 route groups
- ✅ Phase 8 — Deployment guide & security checklist (`docs/03-deployment.md`)
- ✅ Phase 5 — Frontend (React 19 SPA): all module pages, POS, dashboard charts, reports with PDF/Excel export, role-aware nav; strict `tsc -b` = 0 errors and `vite build` succeeds (routes code-split)

### Frontend — Getting Started

```bash
cd client
cp .env.example .env          # set VITE_API_BASE_URL to your running API
npm install
npm run dev                   # http://localhost:5173
```

See `client/README.md` for the full frontend overview.

### Backend API surface (`/api/v1`)

`auth` (login, refresh, logout, me, change/forgot/reset password) · `users` · `products` (+categories) · `inventory` (stock-in, adjust, low-stock, per-product movements) · `suppliers` · `customers` (+purchase history) · `sales` (POS, receipt PDF) · `reports` (6 reports × json/pdf/excel) · `dashboard` (summary, sales-trend).

### Testing

```bash
cd server
npm test                      # full suite (spins up in-memory MongoDB replica set)
```

The integration tests require the MongoDB binary to be downloadable by `mongodb-memory-server` (it self-downloads on first run in a normal dev/CI environment).
