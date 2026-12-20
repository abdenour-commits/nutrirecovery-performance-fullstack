# NutriRecovery Performance (BetterFit)

Full-stack digital sports recovery, personalized football nutrition, performance tracking, readiness monitoring, and Supplement Intelligence platform.

The repository is organized as a monorepo with two independent applications:

- **`client/`** — React + TypeScript + Vite + Tailwind CSS frontend (Arabic-first, RTL).
- **`server/`** — Next.js App Router backend API backed by Supabase PostgreSQL.

## Technologies

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite 7, Tailwind CSS v4, Lucide React |
| Backend | Next.js 15 (App Router / Route Handlers), TypeScript, `pg`, `jose`, scrypt password hashing |
| Database | Supabase PostgreSQL (migrations and seed SQL under `server/supabase/`) |
| Tooling | npm, Git, ESLint (Next.js lint script), TypeScript compiler |

## Project Structure

```text
.
├── client/                  # Frontend application
│   ├── src/
│   │   ├── components/      # UI, layout, landing, forms, data views
│   │   ├── data/            # Labels, schemas, landing content
│   │   ├── hooks/           # React hooks
│   │   ├── lib/             # Router, store, error helpers
│   │   ├── pages/           # Application pages
│   │   ├── services/        # API client and session handling
│   │   ├── styles/          # Global Tailwind styles
│   │   └── types/           # API TypeScript types
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── .env.example
│   └── README.md
├── server/                  # Backend application (Next.js App Router)
│   ├── app/
│   │   ├── api/v1/          # auth, recovery, nutrition, performance, wellness,
│   │   │                    # supplements, dashboard, automap
│   │   ├── health/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── lib/                 # config, database, security, services
│   ├── scripts/             # Auth and fake-user seed scripts
│   ├── supabase/            # Migrations, seed.sql, config.toml
│   ├── types/
│   ├── public/openapi.json
│   ├── package.json
│   ├── package-lock.json
│   ├── next.config.mjs
│   ├── middleware.ts
│   ├── .env.example
│   └── README.md
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js 20.19+ (tested with Node 24)
- npm
- A PostgreSQL database (Supabase project recommended) for the backend API

## Installation

Install both applications separately. Lockfiles are committed, so `npm ci` is recommended.

```bash
# Backend
cd server
cp .env.example .env
# Edit .env with your database connection, Supabase keys and auth secret
npm ci

# Frontend
cd ../client
cp .env.example .env
npm ci
```

## Environment Variables

Environment files (`.env`, `.env.*`) are ignored by Git. Only `.env.example` files are committed. Never commit real credentials.

### Backend (`server/.env`)

| Variable | Description |
|---|---|
| `APP_NAME` | Service display name |
| `APP_ENV` | Environment name (`development`, `staging`, `production`) |
| `DEBUG` | Debug flag |
| `API_V1_PREFIX` | API prefix (default `/api/v1`) |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_ANON_KEY` | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (server-side only) |
| `SUPABASE_JWT_SECRET` | Supabase JWT secret |
| `DATABASE_URL` | PostgreSQL URL (`postgresql://...` or `postgresql+psycopg://...`), including SSL mode when required |
| `DB_AUTOMAP_MODE` | Schema auto-mapping mode: `auto`, `reflect`, or `declared` |
| `AUTH_JWT_SECRET` | HS256 signing secret for access/refresh tokens (min 32 chars) |
| `AUTH_ISSUER` | JWT issuer |
| `AUTH_AUDIENCE` | JWT audience |
| `AUTH_ACCESS_TTL` | Access token lifetime in seconds (default `3600`) |
| `AUTH_REFRESH_TTL` | Refresh token lifetime in seconds (default `2592000`) |
| `ALLOW_DEV_AUTH_HEADER` | Legacy dev auth bypass flag (keep `false`) |
| `SEED_ADMIN_PASSWORD` | Password used by seed scripts for the admin account |
| `SEED_COACH_PASSWORD` | Password used by seed scripts for the coach account |
| `SEED_SPECIALIST_PASSWORD` | Password used by seed scripts for the specialist account |
| `SEED_PLAYER_PASSWORD` | Password used by seed scripts for the player account |

### Frontend (`client/.env`)

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL. Empty means same-origin (development proxy handles `/api` and `/health`) |
| `VITE_API_PROXY_TARGET` | Vite dev-server proxy target for `/api` and `/health` (default `http://localhost:3000`) |
| `VITE_ENABLE_DEV_LOGIN` | Development-only flag that shows the legacy dev login form (keep `false` in production) |

## Running the Applications

### 1. Start the backend

```bash
cd server
npm run dev
```

The API runs at `http://localhost:3000`.

Health check: `GET http://localhost:3000/health`

### 2. Start the frontend

```bash
cd client
npm run dev
```

The frontend runs at `http://localhost:5173` and proxies `/api` and `/health` to `VITE_API_PROXY_TARGET` (default `http://localhost:3000`).

### Production builds

```bash
cd server && npm run build && npm run start
cd client && npm run build && npm run preview
```

For production, set `VITE_API_BASE_URL` to the deployed backend URL before building the frontend, and provide all backend environment variables through your hosting platform.

## Database Setup

SQL migrations and seed data are located in `server/supabase/`.

```bash
# Apply migrations with your preferred Supabase workflow, then optionally seed accounts:
cd server
SEED_ADMIN_PASSWORD=... SEED_COACH_PASSWORD=... SEED_SPECIALIST_PASSWORD=... SEED_PLAYER_PASSWORD=... \
  node --env-file=.env scripts/seed-auth.mjs
```

## API Overview

All endpoints are documented in `server/public/openapi.json` and under `/api/v1`:

- `GET /health`
- `POST /api/v1/auth/signup`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`
- `GET /api/v1/auth/me`, `PATCH /api/v1/auth/me`
- `/api/v1/recovery` — muscle recovery protocols and prescriptions
- `/api/v1/nutrition` — nutrition profiles, plans, hydration
- `/api/v1/performance` — sessions, matches, tests, videos, season file
- `/api/v1/wellness` — check-ins, readiness, fatigue alerts
- `/api/v1/supplements` — catalog, interactions, dosage engine, assessments, plans
- `/api/v1/dashboard` — player, coach, specialist and pilot dashboards
- `/api/v1/automap` — schema verification and TypeScript type generation

See `server/README.md` for detailed authentication rules and endpoint behavior.

## Security Notes

- Never commit `.env` files, `accounts.txt`, API keys, tokens, or database credentials.
- Rotate any credentials that were previously committed elsewhere or shared in plain text.
- Use strong, unique values for `AUTH_JWT_SECRET` and seed passwords.
- Keep `VITE_ENABLE_DEV_LOGIN=false` and `ALLOW_DEV_AUTH_HEADER=false` in production.
- Keep Supabase service-role keys on the server only.
