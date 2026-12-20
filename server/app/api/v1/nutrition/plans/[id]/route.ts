import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { HttpError, optionalNumber, optionalString, readBody, toJson, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

const NUMERIC_FIELDS = ["total_calories", "carbs_g", "protein_g", "fat_g", "hydration_target_ml"];

export const PATCH = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);
  const { id } = await ctx.params;

  const existing = await one("select id from public.nutrition_plans where id = $1", [id]);
  if (!existing) {
    throw new HttpError(404, "Nutrition plan not found");
  }

  const body = await readBody(req);
  const sets: string[] = [];
  const values: unknown[] = [];

  for (const field of NUMERIC_FIELDS) {
    if (body[field] !== undefined && body[field] !== null) {
      values.push(Math.trunc(optionalNumber(body[field], 0) ?? 0));
      sets.push(`${field} = $${values.length}`);
    }
  }
  if (body.meal_recommendations !== undefined && body.meal_recommendations !== null) {
    values.push(toJson(body.meal_recommendations));
    sets.push(`meal_recommendations = $${values.length}::jsonb`);
  }
  if (body.coach_notes !== undefined) {
    values.push(optionalString(body.coach_notes));
    sets.push(`coach_notes = $${values.length}`);
  }

  sets.push("coach_modified = true", "updated_at = now()");
  values.push(id);
  const plan = await one(
    `update public.nutrition_plans set ${sets.join(", ")} where id = $${values.length} returning *`,
    values,
  );

  return NextResponse.json(plan);
});

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { id } = await ctx.params;
  ensurePlayerOrStaffAccess(user, id);

  const plans = await query("select * from public.nutrition_plans where player_id = $1 order by plan_date desc", [id]);
  return NextResponse.json(plans);
});
