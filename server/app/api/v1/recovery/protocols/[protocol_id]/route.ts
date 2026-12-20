import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, optionalNumber, readBody, toJson, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

const UPDATABLE = [
  "title",
  "description",
  "modalities",
  "steps",
  "hydration_advice",
  "nutrition_advice",
  "sleep_advice",
  "contraindications",
];
const JSON_FIELDS = new Set(["modalities", "steps", "contraindications"]);

export const PATCH = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);
  const { protocol_id } = await ctx.params;

  const existing = await one("select id from public.recovery_protocols where id = $1", [protocol_id]);
  if (!existing) {
    throw new HttpError(404, "Recovery protocol not found");
  }

  const body = await readBody(req);
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const field of UPDATABLE) {
    if (body[field] !== undefined) {
      values.push(JSON_FIELDS.has(field) ? toJson(body[field]) : body[field]);
      const cast = JSON_FIELDS.has(field) ? "::jsonb" : "";
      sets.push(`${field} = $${values.length}${cast}`);
    }
  }
  if (body.duration_minutes !== undefined) {
    values.push(Math.trunc(optionalNumber(body.duration_minutes, 30) ?? 30));
    sets.push(`duration_minutes = $${values.length}`);
  }

  if (sets.length === 0) {
    const current = await one("select * from public.recovery_protocols where id = $1", [protocol_id]);
    return NextResponse.json(current);
  }

  values.push(protocol_id);
  const protocol = await one(
    `update public.recovery_protocols set ${sets.join(", ")}, updated_at = now()
     where id = $${values.length} returning *`,
    values,
  );
  return NextResponse.json(protocol);
});
