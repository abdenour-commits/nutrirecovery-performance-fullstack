# NutriRecovery Performance — Frontend

React + TypeScript + Vite + Tailwind CSS v4 + Lucide. Arabic-first RTL.

```bash
npm install
cp .env.example .env   # then adjust values if needed
npm run dev            # /api and /health are proxied to VITE_API_PROXY_TARGET (default http://localhost:3000)
npm run build          # type check + production build
```

In production set `VITE_API_BASE_URL` to the deployed backend URL.

## Pages (hash routes)
| Route | Operations |
|---|---|
| `#/` | landing |
| `#/register`, `#/login`, `#/profile` | create profile, dev token, get/update me |
| `#/dashboard` | player dashboard |
| `#/recovery` | protocols (list/create/edit), prescriptions (generate/list/complete) |
| `#/nutrition` | nutrition profile, plans, coach edit, hydration |
| `#/wellness` | check-in, history, fatigue alerts, acknowledge |
| `#/performance` | season file, sessions, tests, videos, matches |
| `#/supplements` | catalogue, interactions, dosage timing, assessments, plans |
| `#/team` | teams, seasons, memberships, players, coach dashboard |
| `#/specialist`, `#/study` | specialist dashboard, pilot evaluations |
| `#/system` | health, database verify/reflect, TypeScript types |

## Sign-in
Accounts live under `/api/v1/auth`. `#/register` creates an account
(`POST /auth/signup`) and `#/login` signs in with username-or-email + password
(`POST /auth/login`). Both store the access + refresh tokens and profile in
`sessionStorage`; protected requests send `Authorization: Bearer <access_token>`.
An expired access token is refreshed once via `POST /auth/refresh`.
Logout (`POST /auth/logout`) is stateless, so the client discards the tokens.
`VITE_ENABLE_DEV_LOGIN=true` (`.env.development` only) keeps the legacy
`POST /auth/token/dev` form available.

## Generated files
`src/types/api.ts`, `src/services/api.ts` and `src/data/schemas.ts` follow the OpenAPI document.

## Open points
- Permissions are enforced by the server only; every role sees every page.
- No list endpoint exists for seasons, matches, sessions, assessments or pilot evaluations, so their IDs are typed in.
- Free-form objects (blood tests, findings, meals, schedules) are entered as JSON.
- No heart-rate field exists; the 92% / 48h / 350+ figures are design placeholders.
- Production calls the backend directly, which needs CORS enabled there (not verified).
