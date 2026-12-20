import { NextRequest, NextResponse } from "next/server";

export class HttpError extends Error {
  status: number;

  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.name = "HttpError";
  }
}

export type RouteContext = { params: Promise<Record<string, string>> };
export type RouteHandler = (req: NextRequest, ctx: RouteContext) => Promise<Response> | Response;

export function isUniqueViolation(error: unknown): boolean {
  return Boolean(error && typeof error === "object" && (error as { code?: string }).code === "23505");
}

export function jsonError(error: unknown): Response {
  if (error instanceof HttpError) {
    return NextResponse.json({ detail: error.message }, { status: error.status });
  }
  console.error("[api] unhandled error:", error);
  return NextResponse.json({ detail: "Internal Server Error" }, { status: 500 });
}

export function withErrors(fn: RouteHandler): RouteHandler {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      return jsonError(error);
    }
  };
}

export async function readBody(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const data = await req.json();
    if (data === null || typeof data !== "object" || Array.isArray(data)) {
      throw new HttpError(422, "Request body must be a JSON object");
    }
    return data as Record<string, unknown>;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(422, "Invalid JSON body");
  }
}

export function required<T = unknown>(body: Record<string, unknown>, field: string): T {
  const value = body[field];
  if (value === undefined || value === null || value === "") {
    throw new HttpError(422, `Field required: ${field}`);
  }
  return value as T;
}

export function optionalString(value: unknown, fallback: string | null = null): string | null {
  if (value === undefined || value === null) return fallback;
  return String(value);
}

export function optionalNumber(value: unknown, fallback: number | null = null): number | null {
  if (value === undefined || value === null || value === "") return fallback;
  const parsed = Number(value);
  if (Number.isNaN(parsed)) throw new HttpError(422, "Invalid numeric value");
  return parsed;
}

export function asNumber(value: unknown, fallback: number): number {
  const parsed = optionalNumber(value, fallback);
  return parsed === null ? fallback : parsed;
}

export function asBoolean(value: unknown, fallback = false): boolean {
  if (value === undefined || value === null) return fallback;
  return Boolean(value);
}

export function asArray<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function asObject(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

export function toJson(value: unknown): string {
  return JSON.stringify(value ?? null);
}

export function round(value: number, decimals = 0): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function uuid(): string {
  return crypto.randomUUID();
}

export function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(value)
  );
}

export function todayString(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function utcStartOfToday(date = new Date()): Date {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
}

export function toIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export function created(data: unknown, status = 201): Response {
  return NextResponse.json(data as Record<string, unknown>, { status });
}

export function ok(data: unknown): Response {
  return NextResponse.json(data as Record<string, unknown>);
}
