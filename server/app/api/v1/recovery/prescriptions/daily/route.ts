import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { optionalString, readBody, required, toJson, todayString, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import type { SessionIntensity } from "@/lib/services/nutrition";
import { buildDailyRecoveryPrescription, selectProtocolCategory } from "@/lib/services/recovery";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const playerId = required<string>(body, "player_id");
  ensurePlayerOrStaffAccess(user, playerId);

  const prescriptionDate = optionalString(body.prescription_date, todayString());
  const sessionIntensity = (optionalString(body.session_intensity, "high") as SessionIntensity) ?? "high";
  const isMatchDayPlusOne = Boolean(body.is_match_day_plus_one ?? false);

  const latestCheckin = await one<{ readiness_score: number | null; sleep_hours: number | null; doms_score: number | null }>(
    `select readiness_score, sleep_hours, doms_score from public.daily_checkins
      where player_id = $1 order by checkin_date desc limit 1`,
    [playerId],
  );
  const nutritionProfile = await one<{ weight_kg: number }>(
    "select weight_kg from public.nutrition_profiles where player_id = $1",
    [playerId],
  );

  const readinessScore =
    latestCheckin && latestCheckin.readiness_score !== null ? Number(latestCheckin.readiness_score) : null;
  const sleepHours = latestCheckin && latestCheckin.sleep_hours !== null ? Number(latestCheckin.sleep_hours) : null;
  const domsScore = latestCheckin && latestCheckin.doms_score !== null ? Number(latestCheckin.doms_score) : null;
  const weightKg = nutritionProfile ? Number(nutritionProfile.weight_kg) : 72.0;

  const category = selectProtocolCategory({
    readiness_score: readinessScore,
    session_intensity: sessionIntensity,
    is_match_day_plus_one: isMatchDayPlusOne,
  });
  const template = await one<{ id: string; steps: string[] }>(
    "select id, steps from public.recovery_protocols where category = $1 limit 1",
    [category],
  );

  const built = buildDailyRecoveryPrescription({
    weight_kg: weightKg,
    readiness_score: readinessScore,
    sleep_hours_last_night: sleepHours,
    doms_score: domsScore,
    session_intensity: sessionIntensity,
    is_match_day_plus_one: isMatchDayPlusOne,
    template_steps: template?.steps ?? null,
  });

  const prescription = await one(
    `insert into public.player_recovery_prescriptions
       (player_id, protocol_id, prescribed_by, prescription_date, readiness_score_snapshot, sleep_target_hours,
        hydration_target_ml, nutrition_focus, movement_recovery_plan, coach_notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10)
     returning *`,
    [
      playerId,
      template?.id ?? null,
      user.id,
      prescriptionDate,
      readinessScore,
      built.sleep_target_hours,
      built.hydration_target_ml,
      built.nutrition_focus,
      toJson(built.movement_recovery_plan),
      optionalString(body.coach_notes),
    ],
  );

  return NextResponse.json(prescription, { status: 201 });
});
