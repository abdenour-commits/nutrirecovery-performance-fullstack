#!/usr/bin/env node
/**
 * Seed usernames + passwords for the existing demo accounts and create an
 * admin account. Run after the auth migration:
 *
 *   node --env-file=.env scripts/seed-auth.mjs
 */
import { randomBytes, scrypt as nodeScrypt } from "node:crypto";
import pg from "pg";

const { Client } = pg;

const N = 16384;
const R = 8;
const P = 1;

function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = randomBytes(16);
    nodeScrypt(password, salt, 64, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) return reject(error);
      resolve(["scrypt", N, R, P, salt.toString("base64url"), key.toString("base64url")].join("$"));
    });
  });
}

const accounts = [
  {
    username: "admin",
    email: "admin@nutrirecovery.app",
    full_name: "System Admin",
    role: "admin",
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  {
    username: "coach",
    email: "coach@nutrirecovery.app",
    role: null,
    password: process.env.SEED_COACH_PASSWORD,
  },
  {
    username: "specialist",
    email: "specialist@nutrirecovery.app",
    role: null,
    password: process.env.SEED_SPECIALIST_PASSWORD,
  },
  {
    username: "yacine",
    email: "player@nutrirecovery.app",
    role: null,
    password: process.env.SEED_PLAYER_PASSWORD,
  },
];

if (accounts.some((account) => !account.password)) {
  console.error("Set SEED_ADMIN_PASSWORD, SEED_COACH_PASSWORD, SEED_SPECIALIST_PASSWORD and SEED_PLAYER_PASSWORD");
  process.exit(1);
}

const connectionString = (process.env.DATABASE_URL ?? "")
  .replace(/^postgresql\+psycopg:\/\//, "postgresql://")
  .replace(/[?&]sslmode=[^&]*/g, "");

if (!connectionString.startsWith("postgres")) {
  console.error("DATABASE_URL must point to PostgreSQL");
  process.exit(1);
}

const client = new Client({
  connectionString,
  ssl: /supabase|pooler|amazonaws/.test(connectionString) ? { rejectUnauthorized: false } : undefined,
});

await client.connect();

try {
  for (const account of accounts) {
    const passwordHash = await hashPassword(account.password);
    const existing = await client.query("select id from public.profiles where lower(email) = lower($1)", [
      account.email,
    ]);

    if (existing.rows.length > 0) {
      await client.query(
        `update public.profiles
         set username = $1, password_hash = $2, is_active = true,
             role = coalesce($3::user_role, role), updated_at = now()
         where lower(email) = lower($4)`,
        [account.username, passwordHash, account.role, account.email],
      );
      console.log(`updated  ${account.username.padEnd(10)} <${account.email}>`);
    } else {
      await client.query(
        `insert into public.profiles (username, email, full_name, role, password_hash, preferred_language, is_active)
         values ($1, $2, $3, $4::user_role, $5, 'fr', true)`,
        [account.username, account.email, account.full_name ?? account.username, account.role ?? "player", passwordHash],
      );
      console.log(`created  ${account.username.padEnd(10)} <${account.email}>`);
    }
  }
  console.log("\nDone. Demo credentials:");
  for (const account of accounts) {
    console.log(`  ${account.username.padEnd(10)} / ${account.password}`);
  }
  console.log("\nChange these passwords via POST /api/v1/auth/change-password.");
} finally {
  await client.end();
}
