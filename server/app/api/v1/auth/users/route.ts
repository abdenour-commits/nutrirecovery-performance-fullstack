import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { createAccount, VALID_ROLES } from "@/lib/accounts";
import { query } from "@/lib/db";
import { HttpError, readBody, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("admin")(user);

  const users = await query(
    `select id, username, email, full_name, role, phone, preferred_language,
            avatar_url, is_active, last_login_at, created_at, updated_at
     from public.profiles
     order by created_at desc`,
  );
  return NextResponse.json(users);
});

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("admin")(user);

  const body = await readBody(req);
  const role = (body.role as string | undefined) ?? "player";
  if (!VALID_ROLES.includes(role as (typeof VALID_ROLES)[number])) {
    throw new HttpError(422, `Invalid role. Allowed: ${VALID_ROLES.join(", ")}`);
  }

  const profile = await createAccount({
    username: body.username,
    password: body.password,
    email: body.email,
    full_name: body.full_name,
    phone: body.phone,
    preferred_language: body.preferred_language,
    role,
  });

  return NextResponse.json(profile, { status: 201 });
});
