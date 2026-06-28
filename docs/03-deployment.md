# Phase 8 — Deployment Guide & Security Checklist

This guide deploys RIMS as three independently hosted services:

| Component | Recommended host | Notes |
|---|---|---|
| Database | **MongoDB Atlas** | M0 free tier is fine to start; a replica set is provided automatically (required for the POS/product transactions). |
| Backend API | **Render** (or Railway/Fly.io) | Stateless Node service; scales horizontally. |
| Frontend SPA | **Vercel** (or Netlify) | Static build served from CDN. |

---

## 1. MongoDB Atlas

1. Create a free cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a user with a strong password and `readWrite` on the app database.
3. **Network Access** → allow your backend host's egress IPs. For Render, either allow `0.0.0.0/0` (simplest) or the published Render IP ranges (tighter).
4. Copy the SRV connection string, e.g. `mongodb+srv://USER:PASS@cluster0.xxxx.mongodb.net/rims?retryWrites=true&w=majority`.

Atlas clusters are replica sets by default, so the multi-document transactions used by the sale and product flows work with no extra configuration.

---

## 2. Backend on Render

1. Push the repo to GitHub. In Render, **New → Web Service** and point at the `server/` directory.
2. Build command: `npm install && npm run build`
3. Start command: `npm start`
4. Add environment variables (see table below).
5. After first deploy, run the seed once from the Render shell: `npm run seed` (optional — creates default users + sample catalogue).

### Required environment variables

| Variable | Example / value | Notes |
|---|---|---|
| `NODE_ENV` | `production` | Disables dev logging and auto-indexing. |
| `PORT` | `5000` | Render injects its own; the app reads `PORT`. |
| `API_PREFIX` | `/api/v1` | |
| `MONGODB_URI` | *(Atlas SRV string)* | Keep secret. |
| `JWT_ACCESS_SECRET` | *(≥ 32 random chars)* | `openssl rand -base64 48` |
| `JWT_REFRESH_SECRET` | *(≥ 32 random chars, different)* | distinct from access secret |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | |
| `BCRYPT_SALT_ROUNDS` | `12` | |
| `MAX_LOGIN_ATTEMPTS` | `5` | account lockout threshold |
| `LOCK_TIME_MINUTES` | `15` | |
| `CLIENT_ORIGIN` | `https://your-app.vercel.app` | CORS allow-list; must match the deployed frontend exactly. |
| `VAT_RATE` | `0.075` | 7.5% Nigerian VAT by default. |
| `CURRENCY` | `NGN` | |

> Production refuses to boot if any required variable is missing — this fail-fast behaviour is intentional.

---

## 3. Frontend on Vercel

1. **New Project** → import the repo, set the root to `client/`.
2. Framework preset: **Vite**. Build command `npm run build`, output `dist`.
3. Set `VITE_API_BASE_URL` to `https://your-backend.onrender.com/api/v1`.
4. Deploy. Copy the resulting URL back into the backend's `CLIENT_ORIGIN` and redeploy the backend so CORS matches.

---

## 4. Security checklist

Already implemented in the codebase:

- [x] Passwords hashed with bcrypt (cost ≥ 12); hashes never serialised (stripped in `toJSON`).
- [x] JWT access tokens (short-lived) + rotating refresh tokens stored only as SHA-256 hashes.
- [x] Account lockout after repeated failed logins; uniform error messages to prevent user enumeration.
- [x] RBAC enforced centrally on every protected route via a single permission matrix.
- [x] Input validation on every write with Zod; structured 422 errors.
- [x] `helmet` security headers; CORS restricted to `CLIENT_ORIGIN`; JSON body size capped.
- [x] Global + auth-specific rate limiting.
- [x] Centralised error handler that never leaks stack traces in production.
- [x] Audit logging of sensitive actions (logins, user/product/sale/inventory changes).
- [x] Stock invariants enforced atomically inside transactions (no negative stock, no oversell).

Operational hardening to do at deploy time:

- [ ] Rotate the default seeded passwords immediately (or skip seeding and create the first admin manually).
- [ ] Restrict Atlas network access to known egress IPs where practical.
- [ ] Enable Render/Vercel automatic TLS (on by default) and force HTTPS.
- [ ] Set up Atlas automated backups.
- [ ] Add uptime monitoring against `GET /api/v1/health`.

---

## 5. Post-deploy smoke test

```bash
# Health
curl https://your-backend.onrender.com/api/v1/health

# Login (default admin) → expect an accessToken
curl -X POST https://your-backend.onrender.com/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Password123"}'
```

A `200` health response and a login that returns `data.tokens.accessToken` confirms the API and database are wired correctly.
