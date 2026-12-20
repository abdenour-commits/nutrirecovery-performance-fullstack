import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import {
  asArray,
  asNumber,
  asObject,
  HttpError,
  optionalString,
  readBody,
  required,
  toJson,
  withErrors,
} from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import type { AthleticGoal } from "@/lib/services/nutrition";
import {
  evaluateSupplementNecessity,
  type SupplementInteractionRow,
  type SupplementRow,
} from "@/lib/services/supplement";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);

  const playerId = required<string>(body, "player_id");
  ensurePlayerOrStaffAccess(user, playerId);

  const age = Math.trunc(asNumber(body.age, 0));
  if (age < 12 || age > 60) throw new HttpError(422, "age must be between 12 and 60");

  const athleticGoal = (optionalString(body.athletic_goal, "performance") as AthleticGoal) ?? "performance";
  const bloodTestsRaw = asObject(body.blood_tests);
  const bloodTests: Record<string, number> = {};
  for (const [key, value] of Object.entries(bloodTestsRaw)) {
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) bloodTests[key] = numeric;
  }

  const supplements = await query<SupplementRow>("select * from public.supplements");
  const interactions = await query<SupplementInteractionRow>("select * from public.supplement_interactions");

  const evaluation = evaluateSupplementNecessity({
    age,
    weight_kg: asNumber(body.weight_kg, 72.0),
    weekly_training_volume_hours: asNumber(body.weekly_training_volume_hours, 0),
    athletic_goal: athleticGoal,
    allergies: asArray<string>(body.allergies),
    medications: asArray<string>(body.medications),
    health_conditions: asArray<string>(body.health_conditions),
    blood_tests: bloodTests,
    supplements,
    interactions,
    training_time: optionalString(body.training_time, "17:00") ?? "17:00",
    sleep_time: optionalString(body.sleep_time, "23:00") ?? "23:00",
  });

  const assessment = await one(
    `insert into public.supplement_assessments
       (player_id, assessed_by, age, sport_type, weekly_training_volume_hours, athletic_goal,
        current_diet_summary, current_supplements, allergies, medications, health_conditions, blood_tests,
        recommended_supplements, interactions_detected, requires_specialist_review)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13::jsonb,$14::jsonb,$15)
     returning *`,
    [
      playerId,
      user.id,
      age,
      optionalString(body.sport_type, "football"),
      asNumber(body.weekly_training_volume_hours, 0),
      athleticGoal,
      optionalString(body.current_diet_summary),
      toJson(asArray(body.current_supplements)),
      toJson(asArray(body.allergies)),
      toJson(asArray(body.medications)),
      toJson(asArray(body.health_conditions)),
      toJson(bloodTests),
      toJson(evaluation.recommended_supplements),
      toJson(evaluation.interactions_detected),
      evaluation.requires_specialist_review,
    ],
  );

  return NextResponse.json(assessment, { status: 201 });
});
