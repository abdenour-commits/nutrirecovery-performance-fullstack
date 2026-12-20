import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import type { NextRequest } from "next/server";

import { config } from "./config";
import { HttpError, isUuid } from "./http";

const authSecret = new TextEncoder().encode(config.AUTH_JWT_SECRET);
const supabaseSecret = new TextEncoder().encode(config.SUPABASE_JWT_SECRET);

export type AuthenticatedUser = {
  id: string;
  email: string;
  role: string;
  full_name: string;
  username: string;
};

export type TokenUser = {
  id: string;
  email: string;
  username: string;
  role: string;
  full_name: string;
};

export type IssuedTokens = {
  access_token: string;
  refresh_token: string;
  token_type: "bearer";
  expires_in: number;
  refresh_expires_in: number;
};

type VerifyOptions = {
  algorithms: string[];
  issuer?: string;
  audience?: string;
};

function unixNow(): number {
  return Math.floor(Date.now() / 1000);
}

async function signToken(user: TokenUser, type: "access" | "refresh", ttl: number): Promise<string> {
  const issuedAt = unixNow();
  return new SignJWT({
    sub: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    full_name: user.full_name,
    typ: type,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(config.AUTH_ISSUER)
    .setAudience(config.AUTH_AUDIENCE)
    .setIssuedAt(issuedAt)
    .setJti(crypto.randomUUID())
    .setExpirationTime(issuedAt + ttl)
    .sign(authSecret);
}

export function signAccessToken(user: TokenUser): Promise<string> {
  return signToken(user, "access", config.AUTH_ACCESS_TTL);
}

export function signRefreshToken(user: TokenUser): Promise<string> {
  return signToken(user, "refresh", config.AUTH_REFRESH_TTL);
}

export async function issueTokens(user: TokenUser): Promise<IssuedTokens> {
  const [access_token, refresh_token] = await Promise.all([signAccessToken(user), signRefreshToken(user)]);
  return {
    access_token,
    refresh_token,
    token_type: "bearer",
    expires_in: config.AUTH_ACCESS_TTL,
    refresh_expires_in: config.AUTH_REFRESH_TTL,
  };
}

async function tryVerify(token: string, secret: Uint8Array, options: VerifyOptions): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret, options);
    return payload;
  } catch {
    return null;
  }
}

function claimsToUser(claims: JWTPayload): AuthenticatedUser {
  const sub = claims.sub;
  if (!sub || !isUuid(sub)) {
    throw new HttpError(401, "Token missing valid sub claim");
  }

  const metadata =
    claims.user_metadata && typeof claims.user_metadata === "object" && !Array.isArray(claims.user_metadata)
      ? (claims.user_metadata as Record<string, unknown>)
      : {};

  let role = String(claims.role ?? metadata.role ?? claims.app_role ?? "player");
  if (role === "authenticated") {
    role = String(claims.app_role ?? metadata.role ?? "player");
  }

  const email = String(claims.email ?? "");
  const username = String(claims.username ?? (email ? email.split("@")[0] : ""));
  const fullName = String(claims.full_name ?? metadata.full_name ?? claims.name ?? username);

  return { id: sub, email, role, full_name: fullName, username };
}

/**
 * Stateless authentication: verifies the JWT signature and reads identity,
 * role and profile data straight from the token claims. No database access.
 */
export async function authenticateToken(token: string): Promise<AuthenticatedUser> {
  const ours = await tryVerify(token, authSecret, {
    algorithms: ["HS256"],
    issuer: config.AUTH_ISSUER,
    audience: config.AUTH_AUDIENCE,
  });
  if (ours) {
    if (ours.typ === "refresh") {
      throw new HttpError(401, "Refresh token cannot be used as an access token");
    }
    if (ours.typ !== undefined && ours.typ !== "access") {
      throw new HttpError(401, "Invalid token type");
    }
    return claimsToUser(ours);
  }

  // Backwards compatibility with Supabase-issued access tokens.
  const legacy = await tryVerify(token, supabaseSecret, { algorithms: ["HS256"] });
  if (legacy) {
    return claimsToUser(legacy);
  }

  throw new HttpError(401, "Invalid or expired token");
}

export async function verifyRefreshToken(token: string): Promise<AuthenticatedUser> {
  try {
    const { payload } = await jwtVerify(token, authSecret, {
      algorithms: ["HS256"],
      issuer: config.AUTH_ISSUER,
      audience: config.AUTH_AUDIENCE,
    });
    if (payload.typ !== "refresh") {
      throw new HttpError(401, "Invalid refresh token");
    }
    return claimsToUser(payload);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    const message = error instanceof Error && /exp/i.test(error.message) ? "Refresh token expired" : "Invalid refresh token";
    throw new HttpError(401, message);
  }
}

export const MOBILE_CLIENT_HEADER = "x-client-platform";

export function isMobileClient(req: NextRequest): boolean {
  return req.headers.get(MOBILE_CLIENT_HEADER)?.trim().toLowerCase() === "mobile";
}

export function ensureMobilePlayerRole(req: NextRequest, role: string): void {
  if (isMobileClient(req) && role !== "player") {
    throw new HttpError(403, "The mobile app is available to player accounts only.");
  }
}

/**
 * Client boundary between the website and the mobile app:
 * - mobile requests are player-only;
 * - website requests are staff/admin-only (players cannot sign in on the web).
 */
export function ensureClientRoleAllowed(req: NextRequest, role: string): void {
  if (isMobileClient(req)) {
    if (role !== "player") {
      throw new HttpError(403, "The mobile app is available to player accounts only.");
    }
    return;
  }
  if (role === "player") {
    throw new HttpError(403, "Player accounts can only access the platform through the mobile application.");
  }
}

export async function getCurrentUser(req: NextRequest): Promise<AuthenticatedUser> {
  const authorization = req.headers.get("authorization");
  if (!authorization || !authorization.toLowerCase().startsWith("bearer ")) {
    throw new HttpError(401, "Authentication required. Provide Authorization: Bearer <jwt>.");
  }
  const user = await authenticateToken(authorization.slice(7).trim());
  ensureClientRoleAllowed(req, user.role);
  return user;
}

export function normalizeUsername(value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new HttpError(422, "username is required");
  }
  const username = value.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
    throw new HttpError(422, "username must be 3-32 chars using a-z, 0-9, dot, underscore or hyphen");
  }
  return username;
}

export function requireRoles(...allowedRoles: string[]) {
  return (user: AuthenticatedUser): AuthenticatedUser => {
    if (!allowedRoles.includes(user.role) && user.role !== "admin") {
      throw new HttpError(
        403,
        `Role '${user.role}' is not authorized for this action. Required: ${allowedRoles.join(", ")}`,
      );
    }
    return user;
  };
}

export function ensurePlayerOrStaffAccess(user: AuthenticatedUser, targetPlayerId: string): void {
  if (user.role === "player" && user.id !== targetPlayerId) {
    throw new HttpError(403, "Players may only view or modify their own records.");
  }
}

// ---------------------------------------------------------------------------
// Legacy Supabase-compatible token helpers (kept for /auth/token/dev).
// ---------------------------------------------------------------------------

export async function createSupabaseToken(
  payload: Record<string, unknown>,
  expiresInSeconds = 3600,
): Promise<string> {
  const now = unixNow();
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresInSeconds)
    .sign(supabaseSecret);
}

export async function decodeSupabaseToken(token: string): Promise<Record<string, unknown>> {
  try {
    const { payload } = await jwtVerify(token, supabaseSecret, { algorithms: ["HS256"] });
    return payload as Record<string, unknown>;
  } catch (error) {
    const message = error instanceof Error && /exp/i.test(error.message) ? "Token expired" : "Invalid token signature";
    throw new HttpError(401, message);
  }
}
