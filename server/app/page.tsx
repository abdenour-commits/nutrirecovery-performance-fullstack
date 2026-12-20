import { config } from "@/lib/config";

const modules = [
  ["GET", "/api/v1/recovery/protocols", "System 1 — Muscle Recovery Protocols"],
  ["GET", "/api/v1/nutrition/profiles/{player_id}", "System 2 — Sports Nutrition & Hydration"],
  ["GET", "/api/v1/performance/season-file/{player_id}", "System 3 — Performance Lab & Season File"],
  ["GET", "/api/v1/wellness/checkins/{player_id}", "System 4 — Sleep, Readiness & Fatigue Warnings"],
  ["GET", "/api/v1/dashboard/player/{player_id}", "System 5 — Role Dashboards & Pilot Study"],
  ["GET", "/api/v1/supplements", "Module 4 — BetterFit Supplement Intelligence"],
  ["GET", "/api/v1/automap/verify", "Supabase DB Auto-Mapping"],
];

export default function HomePage() {
  return (
    <main style={{ maxWidth: 880, margin: "0 auto" }}>
      <h1>{config.APP_NAME}</h1>
      <p>
        NutriRecovery Performance (BetterFit) Backend API — Next.js App Router rewrite of the FastAPI service, backed
        by the same Supabase PostgreSQL database.
      </p>
      <p>
        <a href="/api/v1/automap/verify">Verify DB mapping</a> · <a href="/health">Health</a> ·{" "}
        <a href="/openapi.json">OpenAPI JSON</a>
      </p>
      <h2>Core Modules</h2>
      <ul>
        {modules.map(([method, route, label]) => (
          <li key={route}>
            <code>
              {method} {route}
            </code>{" "}
            — {label}
          </li>
        ))}
      </ul>
    </main>
  );
}
