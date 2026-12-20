export type AppEnv = "development" | "staging" | "production" | "test";
export type AutomapMode = "auto" | "reflect" | "declared";

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return value.toLowerCase() === "true";
}

function int(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
}

export const config = {
  APP_NAME: process.env.APP_NAME ?? "NutriRecovery Performance API",
  APP_VERSION: "1.0.0",
  APP_ENV: (process.env.APP_ENV ?? "development") as AppEnv,
  DEBUG: bool(process.env.DEBUG, true),
  API_V1_PREFIX: process.env.API_V1_PREFIX ?? "/api/v1",

  SUPABASE_URL: process.env.SUPABASE_URL ?? "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  SUPABASE_JWT_SECRET:
    process.env.SUPABASE_JWT_SECRET ??
    "dev-super-secret-jwt-token-with-at-least-32-characters",

  DATABASE_URL: process.env.DATABASE_URL ?? "sqlite:///./nutrirecovery_dev.db",
  DB_AUTOMAP_MODE: (process.env.DB_AUTOMAP_MODE ?? "auto") as AutomapMode,

  AUTH_JWT_SECRET:
    process.env.AUTH_JWT_SECRET ??
    process.env.SUPABASE_JWT_SECRET ??
    "dev-only-insecure-auth-secret-change-me-at-least-32-chars",
  AUTH_ISSUER: process.env.AUTH_ISSUER ?? "nutrirecovery",
  AUTH_AUDIENCE: process.env.AUTH_AUDIENCE ?? "nutrirecovery-api",
  AUTH_ACCESS_TTL: int(process.env.AUTH_ACCESS_TTL, 3600),
  AUTH_REFRESH_TTL: int(process.env.AUTH_REFRESH_TTL, 60 * 60 * 24 * 30),

  ALLOW_DEV_AUTH_HEADER: bool(process.env.ALLOW_DEV_AUTH_HEADER, false),
} as const;

/** node-postgres only understands plain postgres:// / postgresql:// URLs. */
export function normalizedDatabaseUrl(): string {
  return config.DATABASE_URL.replace(/^postgresql\+psycopg:\/\//, "postgresql://").replace(
    /^postgres\+psycopg:\/\//,
    "postgres://",
  );
}

export const isPostgres = normalizedDatabaseUrl().startsWith("postgres");

export function supabaseConfigured(): boolean {
  return Boolean(config.SUPABASE_URL && (config.SUPABASE_ANON_KEY || config.SUPABASE_SERVICE_ROLE_KEY));
}
