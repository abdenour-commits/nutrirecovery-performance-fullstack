import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, readBody, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

const VALID_ROLES = ["player", "coach", "specialist", "nutritionist", "admin"];

const UPDATABLE = ["full_name", "phone", "preferred_language", "role", "is_active"];

export const PATCH = withErrors(async (req: NextRequest, ctx) => {
  const admin = await getCurrentUser(req);
  requireRoles("admin")(admin);

  const { user_id } = await ctx.params;
  const body = await readBody(req);

  if (body.role !== undefined && !VALID_ROLES.includes(String(body.role))) {
    throw new HttpError(422, `Invalid role. Allowed: ${VALID_ROLES.join(", ")}`);
  }
  if (user_id === admin.id && (body.is_active === false || (body.role !== undefined && body.role !== "admin"))) {
    throw new HttpError(422, "You cannot disable or demote your own admin account");
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  for (const field of UPDATABLE) {
    if (body[field] !== undefined) {
      values.push(body[field]);
      sets.push(`${field} = $${values.length}`);
    }
  }
  if (sets.length === 0) {
    throw new HttpError(422, "No updatable fields provided");
  }

  values.push(user_id);
  const profile = await one(
    `update public.profiles
     set ${sets.join(", ")}, updated_at = now()
     where id = $${values.length}
     returning id, username, email, full_name, role, phone, preferred_language,
               avatar_url, is_active, last_login_at, created_at, updated_at`,
    values,
  );
  if (!profile) {
    throw new HttpError(404, "User not found");
  }
  return NextResponse.json(profile);
});
