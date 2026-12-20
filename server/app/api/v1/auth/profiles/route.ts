import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, optionalString, readBody, required, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

const VALID_ROLES = ["player", "coach", "specialist", "nutritionist", "admin"];

// Legacy profile creation endpoint. Restricted to admins because it does not
// set a password; use /api/v1/auth/signup or /api/v1/auth/users instead.
export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("admin")(user);

  const body = await readBody(req);
  const email = required<string>(body, "email");
  const fullName = required<string>(body, "full_name");
  if (fullName.length < 2 || fullName.length > 255) {
    throw new HttpError(422, "full_name must be between 2 and 255 characters");
  }
  const role = (body.role as string | undefined) ?? "player";
  if (!VALID_ROLES.includes(role)) {
    throw new HttpError(422, "Invalid role");
  }

  const existing = await one("select id from public.profiles where email = $1", [email]);
  if (existing) {
    throw new HttpError(409, "Email already registered");
  }

  const profile = await one(
    `insert into public.profiles (email, full_name, role, phone, preferred_language)
     values ($1, $2, $3, $4, $5)
     returning id, username, email, full_name, role, phone, preferred_language,
               avatar_url, is_active, created_at, updated_at`,
    [email, fullName, role, optionalString(body.phone), optionalString(body.preferred_language, "fr")],
  );

  return NextResponse.json(profile, { status: 201 });
});
