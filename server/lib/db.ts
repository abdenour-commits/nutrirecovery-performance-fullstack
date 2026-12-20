import { Pool, types, type PoolClient, type QueryResultRow } from "pg";

import { config, normalizedDatabaseUrl } from "./config";

// Match SQLAlchemy/Pydantic JSON output: numeric -> number, int8 -> number, date -> YYYY-MM-DD string.
types.setTypeParser(1700, (value: string) => parseFloat(value)); // NUMERIC
types.setTypeParser(20, (value: string) => parseInt(value, 10)); // INT8 / BIGINT
types.setTypeParser(1082, (value: string) => value); // DATE kept as string

const rawConnectionString = normalizedDatabaseUrl();
const useSsl =
  rawConnectionString.includes("sslmode=require") || /supabase|pooler|amazonaws/.test(rawConnectionString);

// Strip sslmode from the URL so node-postgres does not force strict certificate
// verification; SSL is configured explicitly below (Supabase pooler uses a
// certificate chain that is not in Node's default trust store).
let connectionString = rawConnectionString;
if (useSsl) {
  try {
    const parsed = new URL(rawConnectionString);
    parsed.searchParams.delete("sslmode");
    parsed.searchParams.delete("uselibpqcompat");
    connectionString = parsed.toString();
  } catch {
    connectionString = rawConnectionString.replace(/[?&]sslmode=[^&]*/gi, "");
  }
}

export const pool = new Pool({
  connectionString,
  max: 5,
  ssl: useSsl ? { rejectUnauthorized: false } : undefined,
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const result = await pool.query<T>(text, params);
  return result.rows;
}

export async function one<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows.length > 0 ? rows[0] : null;
}

export async function scalar<T = unknown>(text: string, params: unknown[] = []): Promise<T | null> {
  const row = await one<QueryResultRow>(text, params);
  if (!row) return null;
  const values = Object.values(row);
  return (values.length > 0 ? values[0] : null) as T | null;
}

export async function withTransaction<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export { config };
