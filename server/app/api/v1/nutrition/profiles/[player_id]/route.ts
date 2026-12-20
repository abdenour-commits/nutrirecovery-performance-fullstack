import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import {
  asArray,
  asNumber,
  HttpError,
  optionalString,
  readBody,
  required,
  toJson,
  withErrors,
} from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import {
  calculatePlayerNutritionTargets,
  type AthleticGoal,
  type FootballPosition,
  type TrainingPhase,
} from "@/lib/services/nutrition";

export const dynamic = "force-dynamic";

export const PUT = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { player_id: playerId } = await ctx.params;
  ensurePlayerOrStaffAccess(user, playerId);

  const body = await readBody(req);

  const age = Math.trunc(asNumber(body.age, 0));
  const weightKg = asNumber(body.weight_kg, 0);
  const heightCm = asNumber(body.height_cm, 0);
  if (age < 12 || age > 60) throw new HttpError(422, "age must be between 12 and 60");
  if (weightKg <= 30 || weightKg >= 200) throw new HttpError(422, "weight_kg must be between 30 and 200");
  if (heightCm <= 120 || heightCm >= 230) throw new HttpError(422, "height_cm must be between 120 and 230");

  const position = (optionalString(body.position, "CM") as FootballPosition) ?? "CM";
  const weeklySessions = Math.trunc(asNumber(body.weekly_sessions, 5));
  const trainingPhase = (optionalString(body.training_phase, "in_season") as TrainingPhase) ?? "in_season";
  const athleticGoal = (optionalString(body.athletic_goal, "performance") as AthleticGoal) ?? "performance";

  const targets = calculatePlayerNutritionTargets({
    age,
    weight_kg: weightKg,
    height_cm: heightCm,
    position,
    weekly_sessions: weeklySessions,
    training_phase: trainingPhase,
    athletic_goal: athleticGoal,
  });

  const isStaffManager = user.role === "coach" || user.role === "specialist" || user.role === "nutritionist";
  const managedBy = isStaffManager ? user.id : null;

  const existing = await one("select id from public.nutrition_profiles where player_id = $1", [playerId]);

  let profile;
  if (!existing) {
    profile = await one(
      `insert into public.nutrition_profiles
         (player_id, managed_by_coach_id, age, weight_kg, height_cm, position, weekly_sessions,
          training_load_start_date, training_phase, next_match_at, athletic_goal, dietary_habits,
          food_preferences, allergies, daily_calorie_target, carbs_target_g, protein_target_g,
          fat_target_g, hydration_target_ml, updated_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15,$16,$17,$18,$19,$20)
       returning *`,
      [
        playerId,
        managedBy,
        age,
        weightKg,
        heightCm,
        position,
        weeklySessions,
        optionalString(body.training_load_start_date),
        trainingPhase,
        optionalString(body.next_match_at),
        athleticGoal,
        optionalString(body.dietary_habits),
        toJson(asArray(body.food_preferences)),
        toJson(asArray(body.allergies)),
        targets.daily_calorie_target,
        targets.carbs_target_g,
        targets.protein_target_g,
        targets.fat_target_g,
        targets.hydration_target_ml,
        user.id,
      ],
    );
  } else {
    profile = await one(
      `update public.nutrition_profiles set
         managed_by_coach_id = CASE WHEN $2 THEN $3 ELSE managed_by_coach_id END,
         age = $4, weight_kg = $5, height_cm = $6, position = $7, weekly_sessions = $8,
         training_load_start_date = $9, training_phase = $10, next_match_at = $11, athletic_goal = $12,
         dietary_habits = $13, food_preferences = $14::jsonb, allergies = $15::jsonb,
         daily_calorie_target = $16, carbs_target_g = $17, protein_target_g = $18,
         fat_target_g = $19, hydration_target_ml = $20, updated_by = $21, updated_at = now()
       where player_id = $1 returning *`,
      [
        playerId,
        isStaffManager,
        user.id,
        age,
        weightKg,
        heightCm,
        position,
        weeklySessions,
        optionalString(body.training_load_start_date),
        trainingPhase,
        optionalString(body.next_match_at),
        athleticGoal,
        optionalString(body.dietary_habits),
        toJson(asArray(body.food_preferences)),
        toJson(asArray(body.allergies)),
        targets.daily_calorie_target,
        targets.carbs_target_g,
        targets.protein_target_g,
        targets.fat_target_g,
        targets.hydration_target_ml,
        user.id,
      ],
    );
  }

  return NextResponse.json(profile);
});

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { player_id: playerId } = await ctx.params;
  ensurePlayerOrStaffAccess(user, playerId);

  const profile = await one("select * from public.nutrition_profiles where player_id = $1", [playerId]);
  if (!profile) {
    throw new HttpError(404, "Nutrition profile not found");
  }
  return NextResponse.json(profile);
});
