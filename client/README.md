# RIMS — Frontend (React 19 SPA)

The operations console for the Restaurant Information Management System: point of sale, inventory, products, suppliers, customers, sales history, reporting, and user management, with role-aware navigation.

## Stack

React 19 · Vite 6 · TypeScript (strict) · TailwindCSS · TanStack Query · React Hook Form + Zod · React Router 7 · Recharts · react-hot-toast · axios.

## Getting started

```bash
cd client
cp .env.example .env          # set VITE_API_BASE_URL to your running API
npm install
npm run dev                   # http://localhost:5173
```

The dev server expects the backend at `VITE_API_BASE_URL` (default `http://localhost:5000/api/v1`). Sign in with a seeded account (e.g. `admin` / `Password123`).

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) then production build to `dist/` |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Strict type check |

## How it's organised

```
src/
  lib/         api client (+ token refresh), query client, utils, permission mirror
  types/       shared API types
  context/     AuthContext (session, login/logout, restore-on-reload)
  components/
    ui/        Button, inputs, Badge, Card, Modal, Table, states
    common/    PageHeader, StatCard, SearchInput
    layout/    AppLayout (role-aware sidebar), ProtectedRoute, RequirePermission
  features/    one folder per module: <module>.api.ts (TanStack hooks) + page(s)
```

### Notable behaviours

- **Token refresh** — a single-flight axios interceptor silently refreshes the access token on `401` and replays the request; if refresh fails the app signs out cleanly.
- **Role-aware UI** — the sidebar and routes are filtered by a client-side mirror of the server permission matrix (`lib/constants.ts`). The server remains the real authority; the UI mirror only avoids showing actions a role can't perform.
- **Code-split routes** — each page is lazy-loaded, so the charting-heavy dashboard doesn't weigh down the initial bundle.
- **Receipts & reports** — receipts open as PDF blobs in a new tab; reports preview as JSON and download as PDF or Excel from the same screen.

## Deploy

Build and host the static `dist/` on Vercel/Netlify. Set `VITE_API_BASE_URL` to the deployed API and add that frontend origin to the backend's `CLIENT_ORIGIN`. See `../docs/03-deployment.md`.
