# RIMS — Phase 1: Requirements Analysis & Software Requirements Specification (SRS)

**Project:** Design and Implementation of a Computerised Information System for a Small Restaurant Business
**System:** Restaurant Information Management System (RIMS)
**Authority:** Where the project documentation (Ch. 1–5) and the PDR disagree, **the PDR governs**. The Ch. 1–5 stack (PHP/MySQL/LAN) is superseded by the PDR's MERN/TypeScript/MongoDB Atlas stack; the *objectives* (automation, accuracy, efficiency, secure access, reporting) are preserved.

---

## 1. Document Purpose

This SRS translates the academic project documentation and the PDR into a single engineering specification. It is the contract that the design (Phase 2), database (Phase 3), and implementation (Phases 4–8) are built against.

---

## 2. Actors

| Actor | Source | Description |
|---|---|---|
| **Administrator** | PDR §3 | Full system owner. Manages users, products, inventory, suppliers, customers, configuration, and views all reports. Maps to the documentation's *Owner/Manager*. |
| **Sales Clerk** | PDR §3 | Operates the POS. Processes sales, prints receipts, manages customers, views sales history. Maps to *Sales Clerk / Cashier*. |
| **Inventory Clerk** | PDR §3 | Manages product catalogue, stock movements, and suppliers; receives deliveries; monitors stock levels. Maps to *Inventory Clerk*. |
| **System (automated)** | Derived | Performs inventory deduction on sale, low-stock detection, audit logging, account lockout, token refresh. |

---

## 3. Functional Requirements

Each requirement has a stable ID (`FR-<module>-<n>`) referenced by user stories, acceptance criteria, and tests.

### FR-AUTH — Authentication & Authorization
- **FR-AUTH-1** The system shall authenticate users by username + password.
- **FR-AUTH-2** Passwords shall be stored only as bcrypt hashes (cost ≥ 12).
- **FR-AUTH-3** The system shall issue a short-lived JWT access token and a long-lived refresh token on login.
- **FR-AUTH-4** The system shall rotate refresh tokens and allow logout (refresh-token revocation).
- **FR-AUTH-5** The system shall enforce role-based access control (RBAC) on every protected route.
- **FR-AUTH-6** The system shall lock an account for a cooldown period after 5 consecutive failed login attempts.
- **FR-AUTH-7** The system shall support password reset.
- **FR-AUTH-8** Usernames shall be unique; passwords shall meet a strong-password policy.

### FR-USER — User Management (Administrator only)
- **FR-USER-1..4** Create, read, update, delete users.
- **FR-USER-5** Assign exactly one role per user (`ADMINISTRATOR | SALES_CLERK | INVENTORY_CLERK`).
- **FR-USER-6** Activate / deactivate (soft-disable) a user without deletion.

### FR-DASH — Dashboard
- **FR-DASH-1** Show total sales today, weekly revenue, monthly revenue.
- **FR-DASH-2** Show total customers, total products, low-stock count.
- **FR-DASH-3** Show recent transactions and top-selling products.
- **FR-DASH-4** Provide daily / weekly / monthly sales chart series.

### FR-PROD — Product Management
- **FR-PROD-1..4** Create, update, delete (soft), view products.
- **FR-PROD-5** Fields: name, category, description, selling price, cost price, image, reorder level.
- **FR-PROD-6** Selling/cost price must be positive; name is required and unique within category.

### FR-INV — Inventory Management
- **FR-INV-1** Add stock (stock-in), update stock, manual adjustment (with reason).
- **FR-INV-2** Maintain immutable stock-movement history.
- **FR-INV-3** Emit low-stock notifications when `quantityInStock <= reorderLevel`.
- **FR-INV-4** Stock shall never become negative (hard invariant).
- **FR-INV-5** Inventory shall be deducted automatically and atomically on each sale.

### FR-SUP — Supplier Management
- **FR-SUP-1..4** Create, update, delete (soft), view suppliers.
- **FR-SUP-5** Fields: company name, contact person, phone, email, address.

### FR-CUST — Customer Management
- **FR-CUST-1..4** Create, update, delete (soft), search customers.
- **FR-CUST-5** Maintain per-customer purchase history.
- **FR-CUST-6** Fields: full name, phone, email, address, credit balance.

### FR-POS — Sales Processing (Point of Sale)
- **FR-POS-1** Search products and add to cart with quantity.
- **FR-POS-2** Remove cart items; recompute subtotal, VAT, and total in real time.
- **FR-POS-3** Accept payment type: cash | transfer | card.
- **FR-POS-4** On confirmation, atomically: persist sale + line items, deduct inventory, write audit log, generate a receipt.
- **FR-POS-5** Reject a sale that would drive any stock negative.

### FR-RPT — Reporting
- **FR-RPT-1** Daily / weekly / monthly sales reports.
- **FR-RPT-2** Inventory report, low-stock report.
- **FR-RPT-3** Supplier report, customer report, top-selling-products report.
- **FR-RPT-4** Export every report to **PDF** (PDFKit) and **Excel** (ExcelJS).
- **FR-RPT-5** Filter by date range, product category, customer, supplier.

### FR-LOG — Audit Logging
- **FR-LOG-1** Record: login, logout, product create/update/delete, sale creation, inventory update.
- **FR-LOG-2** Each entry: user, action, timestamp, description, (entity ref, IP).

---

## 4. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-SEC-1 | Security | JWT auth; bcrypt password hashing (cost ≥ 12). |
| NFR-SEC-2 | Security | Prevent NoSQL injection (Mongoose casting + input validation), XSS, and enable CORS allow-listing. |
| NFR-SEC-3 | Security | Validate **all** inputs with Zod at the boundary. |
| NFR-SEC-4 | Security | Rate-limit authentication and global API traffic; set secure HTTP headers (Helmet). |
| NFR-PERF-1 | Performance | Login < 1 s; product search < 0.5 s; sale processing < 2 s; report generation < 5 s (indexed queries; lean reads). |
| NFR-REL-1 | Reliability | Maintain data integrity via multi-document transactions for sales/purchases. |
| NFR-REL-2 | Reliability | Prevent duplicate transactions (idempotency on POS submit). |
| NFR-SCAL-1 | Scalability | Stateless API (horizontally scalable), multiple concurrent users, cloud-ready, branch-expansion-ready schema. |
| NFR-UX-1 | Usability | Modern, clean, responsive, mobile-friendly, accessible; dark mode; loading/empty/error states; toast notifications; global search. |
| NFR-MAINT-1 | Maintainability | Clean Architecture, SOLID, Repository + Service + MVC layering, strict TypeScript. |

---

## 5. Business Rules

| ID | Rule |
|---|---|
| BR-1 | Inventory deduction on a sale and the sale record are **all-or-nothing** (single transaction). |
| BR-2 | Stock quantity is constrained `>= 0` at the schema and service layer. |
| BR-3 | A sale is only valid if every line item has sufficient stock at commit time. |
| BR-4 | A receipt is generated only after a successful, committed sale. |
| BR-5 | Low-stock status is derived: `quantityInStock <= reorderLevel`. |
| BR-6 | Prices (selling, cost, unit price, subtotal, total) must be non-negative; quantities must be positive integers. |
| BR-7 | One role per user; permissions derive from role via a fixed permission matrix. |
| BR-8 | Account locks after 5 failed logins within the window; unlocks after the cooldown. |
| BR-9 | Deletes are **soft** (`isActive = false`) for users, products, suppliers, customers to preserve historical/financial integrity. |
| BR-10 | VAT is computed as a configurable rate on the cart subtotal (default 7.5%, Nigeria). |

---

## 6. Data Requirements

Nine collections (PDR §8): `users, products, inventory, suppliers, customers, sales, sale_items, purchases, activity_logs`.
Key data elements, types, and relationships are specified in **Phase 2 — System Design** and **Phase 3 — Database Design**. Monetary values are stored as numbers in the smallest practical unit semantics (two-decimal currency) with validation; all timestamps are UTC.

---

## 7. User Stories (with embedded acceptance criteria)

> Format: *As a `<role>`, I want `<capability>` so that `<value>`.* AC in Given/When/Then.

**US-1 (Administrator) — Manage users**
*As an Administrator, I want to create users with roles so that staff have appropriately scoped access.*
- **AC:** Given I am authenticated as Administrator, when I POST a valid user with a role, then the user is created with a bcrypt-hashed password and appears in the user list; a non-Administrator receives `403`.

**US-2 (Any user) — Secure login**
*As a user, I want to log in securely so that only I can access my account.*
- **AC:** Given valid credentials, when I log in, then I receive an access token + refresh token. Given 5 consecutive wrong passwords, when I try again, then I am locked out with a clear message until cooldown expires.

**US-3 (Sales Clerk) — Process a sale**
*As a Sales Clerk, I want to ring up items and take payment so that I can complete a customer transaction quickly.*
- **AC:** Given items in the cart with sufficient stock, when I submit the sale, then a sale + line items are persisted, inventory is decremented atomically, an audit log is written, and a receipt is returned — all within one transaction. Given any item lacks stock, when I submit, then the whole sale is rejected and no stock changes.

**US-4 (Inventory Clerk) — Receive stock & see low-stock alerts**
*As an Inventory Clerk, I want to add stock and be alerted when items run low so that I can reorder in time.*
- **AC:** Given a stock-in of N units, when saved, then `quantityInStock` increases by N and a movement record is logged. Given stock drops to/below reorder level, when I view the dashboard, then the item shows in low-stock alerts.

**US-5 (Sales Clerk) — Find a customer**
*As a Sales Clerk, I want to search customers by name/phone so that I can attach a sale and view history.*
- **AC:** Given a search term, when I search, then matching active customers return in < 0.5 s.

**US-6 (Administrator) — Generate & export reports**
*As an Administrator, I want filtered reports exported to PDF/Excel so that I can analyse and archive performance.*
- **AC:** Given a date range, when I request the daily sales report as PDF and Excel, then both files download with correct totals.

**US-7 (Any user) — Dark mode & responsive UI**
*As a user, I want a responsive, dark-mode-capable UI so that I can work comfortably on any device.*
- **AC:** Given any viewport ≥ 320px, when I navigate, then layout adapts; theme toggle persists.

---

## 8. System-Level Acceptance Criteria (from PDR §12)

The project is **Done** when: all modules functional; authentication correct; inventory auto-updates after sales; reports generate; PDF export works; Excel export works; role permissions enforced; dashboard analytics correct; responsive on desktop & mobile; the application builds with **zero** TypeScript errors.

---

## 9. Traceability (sample)

| Objective (Ch.1) | PDR Module | FR IDs | Tests |
|---|---|---|---|
| Automate sales processing | Sales Processing | FR-POS-1..5 | POS service + integration |
| Manage inventory/stock | Inventory | FR-INV-1..5 | inventory unit + invariant tests |
| Maintain customer records | Customer | FR-CUST-1..6 | customer CRUD tests |
| Generate business reports | Reporting | FR-RPT-1..5 | report service + export tests |
| Secure role-based access | Auth | FR-AUTH-1..8 | auth + rbac tests |
