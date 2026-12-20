import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import {
  asArray,
  asBoolean,
  asNumber,
  optionalNumber,
  optionalString,
  readBody,
  required,
  toJson,
  withErrors,
} from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);

  const body = await readBody(req);
  const plan = await one(
    `insert into public.player_supplement_plans
       (player_id, supplement_id, assessment_id, prescribed_by, calculated_dose, administration_method,
        loading_phase_active, scheduled_times, duration_weeks, caution_flags, is_active)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10::jsonb,true)
     returning *`,
    [
      required(body, "player_id"),
      required(body, "supplement_id"),
      optionalString(body.assessment_id),
      user.id,
      required(body, "calculated_dose"),
      required(body, "administration_method"),
      asBoolean(body.loading_phase_active, false),
      toJson(asArray(body.scheduled_times)),
      optionalNumber(body.duration_weeks, 8),
      toJson(asArray(body.caution_flags)),
    ],
  );

  return NextResponse.json(plan, { status: 201 });
});
