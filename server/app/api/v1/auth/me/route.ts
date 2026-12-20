import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { readBody, withErrors } from "@/lib/http";
import { getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

// Stateless: identity is returned straight from the verified JWT claims.
export const GET = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  return NextResponse.json(user);
});

const UPDATABLE = ["full_name", "phone", "preferred_language", "avatar_url"];

export const PATCH = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);

  const sets: string[] = [];
  const values: unknown[] = [];
  for (const field of UPDATABLE) {
    if (body[field] !== undefined) {
      values.push(body[field]);
      sets.push(`${field} = $${values.length}`);
    }
  }

  const columns = `id, username, email, full_name, role, phone, preferred_language,
                   avatar_url, is_active, created_at, updated_at`;

  if (sets.length === 0) {
    const current = await one(`select ${columns} from public.profiles where id = $1`, [user.id]);
    return NextResponse.json(current);
  }

  values.push(user.id);
  const profile = await one(
    `update public.profiles set ${sets.join(", ")}, updated_at = now()
     where id = $${values.length} returning ${columns}`,
    values,
  );
  return NextResponse.json(profile);
});
