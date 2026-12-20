import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { toTokenUser, type ProfileRow } from "@/lib/accounts";
import { one } from "@/lib/db";
import { HttpError, readBody, required, withErrors } from "@/lib/http";
import { DUMMY_PASSWORD_HASH, validatePassword, verifyPassword } from "@/lib/password";
import { ensureClientRoleAllowed, issueTokens } from "@/lib/security";

export const dynamic = "force-dynamic";

type LoginRow = ProfileRow & { password_hash: string | null };

export const POST = withErrors(async (req: NextRequest) => {
  const body = await readBody(req);
  const rawIdentifier = required<unknown>(body, "username");
  if (typeof rawIdentifier !== "string" || rawIdentifier.trim() === "") {
    throw new HttpError(422, "username must be a non-empty string");
  }
  const identifier = rawIdentifier.trim().toLowerCase();
  const password = validatePassword(body.password);

  const profile = await one<LoginRow>(
    `select id, username, email, password_hash, full_name, role, phone,
            preferred_language, avatar_url, is_active, created_at, updated_at
     from public.profiles
     where lower(username) = $1 or lower(email) = $1
     limit 1`,
    [identifier],
  );

  if (!profile || !profile.password_hash) {
    await verifyPassword(password, DUMMY_PASSWORD_HASH);
    throw new HttpError(401, "Invalid username or password");
  }

  const valid = await verifyPassword(password, profile.password_hash);
  if (!valid) {
    throw new HttpError(401, "Invalid username or password");
  }
  if (!profile.is_active) {
    throw new HttpError(403, "Account is disabled");
  }
  ensureClientRoleAllowed(req, profile.role);

  await one("update public.profiles set last_login_at = now() where id = $1", [profile.id]);

  const tokens = await issueTokens(toTokenUser(profile));
  const { password_hash: _ignored, ...user } = profile;
  return NextResponse.json({ ...tokens, user });
});
