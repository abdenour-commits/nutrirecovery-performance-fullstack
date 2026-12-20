# NutriRecovery Performance (BetterFit) — Next.js Backend API

Next.js (App Router) rewrite of the FastAPI backend for **NutriRecovery Performance**, a digital sports recovery, personalized football nutrition, performance tracking, readiness monitoring, and Supplement Intelligence platform.

The application uses the **same `.env`**, the **same Supabase PostgreSQL database** (tables and fake/sample data already exist), and the **same `/api/v1` endpoints** as the original service.

## Architecture & Modules

- **Supabase PostgreSQL** — the existing 20 normalized tables, 10 enums, triggers and RLS policies are reused as-is. One additive migration (`supabase/migrations/202612100002_auth_credentials.sql`) adds `username`, `password_hash`, `is_active` and `last_login_at` to `public.profiles`.
- **DB Auto-Mapping** — `lib/services/automap.ts` parses `supabase/migrations`, reflects the live PostgreSQL schema via `information_schema`, verifies parity, and can generate `types/supabase.ts`.
- **Own stateless auth** — username/password signup + login with scrypt hashes and HS256 access/refresh JWTs. JWT verification reads identity and role from the token, so the auth path performs **zero SQL queries per request**.
- **5 Core Systems + Module 4**:
  1. **System 1 — Muscle Recovery Protocols** (`/api/v1/recovery`)
  2. **System 2 — Sports Nutrition** (`/api/v1/nutrition`)
  3. **System 3 — Performance Lab & Digital Season File** (`/api/v1/performance`)
  4. **System 4 — Sleep, Wellness & Smart Readiness** (`/api/v1/wellness`)
  5. **System 5 — Role Dashboards & Pilot Study** (`/api/v1/dashboard`)
  6. **Module 4 — BetterFit Supplement Intelligence** (`/api/v1/supplements`)

## Project Structure

```
app/
  api/v1/
    auth/            # signup, login, refresh, me, password, users, teams, seasons, memberships
    recovery/        # protocols + daily prescriptions
    nutrition/       # profiles, plans, hydration
    performance/     # sessions, matches, tests, videos, season file
    wellness/        # check-ins, readiness, fatigue alerts
    supplements/     # catalog, interactions, dosage engine, assessments, plans
    dashboard/       # player, coach, specialist, pilot evaluations
    automap/         # verify, reflect, generated TypeScript types
  health/route.ts
  layout.tsx
  page.tsx
lib/
  config.ts          # same environment variables as the FastAPI Settings
  db.ts              # pg pool + JSON-safe type parsers
  http.ts            # FastAPI-style { detail } errors + helpers
  security.ts        # stateless HS256 access/refresh JWTs + RBAC (no DB on auth path)
  password.ts        # scrypt password hashing/verification
  accounts.ts        # account creation + response sanitization
  services/          # readiness, nutrition, recovery, supplement, automap engines
scripts/seed-auth.mjs # demo usernames/passwords + admin bootstrap
supabase/            # copied migrations, seed.sql and config.toml (reference)
types/supabase.ts    # copied generated Database types
public/openapi.json  # copied OpenAPI 3.1 spec
```

## Quick Start

```bash
npm install
npm run dev        # http://localhost:3000
```

The existing `.env` is used automatically:

```
DATABASE_URL="postgresql+psycopg://...@...pooler.supabase.com:5432/postgres?sslmode=require"
```

`lib/config.ts` normalizes `postgresql+psycopg://` to `postgresql://` for `node-postgres`.

## Authentication (stateless)

Auth is owned by this service: username + password accounts, scrypt password
hashes, and HS256 access/refresh JWTs signed with `AUTH_JWT_SECRET`.

- `POST /api/v1/auth/signup` — website requests require `{ username, password, role: "coach" | "nutritionist", email?, full_name? }`. Admin and player roles are rejected on public signup. Requests with `X-Client-Platform: mobile` always create a `player`.
- `POST /api/v1/auth/login` — `{ username, password }` (username or email). Website login is limited to staff/admin accounts; player accounts are mobile-only. Returns `access_token`, `refresh_token`, `expires_in`.
- `POST /api/v1/auth/refresh` — `{ refresh_token }` → new access + refresh tokens.
- `POST /api/v1/auth/logout` — 204; tokens are discarded client-side.
- `GET  /api/v1/auth/me` — identity straight from token claims (no SQL).
- `PATCH /api/v1/auth/me` — update `full_name`, `phone`, `preferred_language`, `avatar_url`.
- `POST /api/v1/auth/change-password` — `{ current_password, new_password }`.
- `GET  /api/v1/auth/check-username?username=...` — availability check.
- `GET|POST /api/v1/auth/users` — admin-only list/create accounts (any role).
- `PATCH /api/v1/auth/users/{id}` — admin-only role/active/profile updates.

Every protected request uses `Authorization: Bearer <access_token>`. Identity,
role and profile are read from the verified JWT claims, so **the auth check does
no database queries**; endpoints still query the DB for their own business data.
Access tokens expire after `AUTH_ACCESS_TTL` (default 1h), refresh tokens after
`AUTH_REFRESH_TTL` (default 30 days). Because tokens are stateless, logout and
role/password changes do not invalidate already-issued tokens before expiry.

### Mobile client boundary

The mobile app is player-only and sends `X-Client-Platform: mobile` on requests.
When that header is present, `login`, `signup`, `refresh`, `/token/dev`, and
`getCurrentUser` only allow the `player` role, and mobile signup always creates
a player. Requests without the header (the website) are staff/admin-only:
`player` accounts cannot sign up, log in, or use the website APIs. Public
website signup accepts only `coach` or `nutritionist`; admin accounts are
created only through the admin-only user APIs or seed scripts.

Legacy `POST /api/v1/auth/token/dev` still issues a Supabase-compatible token
(disabled in production), and Supabase access tokens are still accepted.
`X-Dev-User-Id` is no longer supported.

### Demo accounts (created by `scripts/seed-auth.mjs`)

| Username | Password env var | Role |
|---|---|---|
| `admin` | `SEED_ADMIN_PASSWORD` | admin |
| `coach` | `SEED_COACH_PASSWORD` | coach |
| `specialist` | `SEED_SPECIALIST_PASSWORD` | specialist |
| `yacine` | `SEED_PLAYER_PASSWORD` | player |

Passwords are supplied through environment variables and are never stored in
the repository. Set strong values before running the seed script, and change
them via `POST /api/v1/auth/change-password`.

## Useful Endpoints

- `GET /health`
- `GET /api/v1/automap/verify`
- `GET /api/v1/automap/typescript-types`
- `GET /api/v1/supplements?mvp_only=true`
- `GET /api/v1/dashboard/coach/{team_id}`
- `GET /api/v1/performance/season-file/{player_id}`

## Scripts

```bash
npm run typecheck
npm run build
npm run start

# after applying the auth migration to the DB
SEED_ADMIN_PASSWORD=... SEED_COACH_PASSWORD=... SEED_SPECIALIST_PASSWORD=... SEED_PLAYER_PASSWORD=... \
  node --env-file=.env scripts/seed-auth.mjs
```
