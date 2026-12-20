import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, optionalString, readBody, required, toJson, todayString, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import {
  calculatePlayerNutritionTargets,
  generateSessionNutritionPlan,
  type AthleticGoal,
  type FootballPosition,
  type SessionIntensity,
  type TrainingPhase,
} from "@/lib/services/nutrition";

export const dynamic = "force-dynamic";

type ProfileRow = {
  age: number;
  weight_kg: number;
  height_cm: number;
  position: FootballPosition;
  weekly_sessions: number;
  training_phase: TrainingPhase;
  athletic_goal: AthleticGoal;
  allergies: string[];
  food_preferences: string[];
};

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const playerId = required<string>(body, "player_id");
  ensurePlayerOrStaffAccess(user, playerId);

  const profile = await one<ProfileRow>("select * from public.nutrition_profiles where player_id = $1", [playerId]);
  if (!profile) {
    throw new HttpError(400, "Create player's nutrition profile before generating a session plan.");
  }

  const sessionType = (optionalString(body.session_type, "moderate") as SessionIntensity) ?? "moderate";
  const planDate = optionalString(body.plan_date, todayString());

  const targets = calculatePlayerNutritionTargets({
    age: profile.age,
    weight_kg: Number(profile.weight_kg),
    height_cm: Number(profile.height_cm),
    position: profile.position,
    weekly_sessions: profile.weekly_sessions,
    training_phase: profile.training_phase,
    athletic_goal: profile.athletic_goal,
    session_intensity: sessionType,
  });

  const meals = generateSessionNutritionPlan({
    weight_kg: Number(profile.weight_kg),
    targets,
    session_type: sessionType,
    session_time: optionalString(body.session_time),
    match_time: optionalString(body.match_time),
    allergies: profile.allergies ?? [],
    food_preferences: profile.food_preferences ?? [],
  });

  const plan = await one(
    `insert into public.nutrition_plans
       (player_id, created_by, plan_date, session_type, session_time, match_time, total_calories,
        carbs_g, protein_g, fat_g, hydration_target_ml, meal_recommendations, coach_modified, coach_notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::jsonb,false,$13)
     returning *`,
    [
      playerId,
      user.id,
      planDate,
      sessionType,
      optionalString(body.session_time),
      optionalString(body.match_time),
      targets.daily_calorie_target,
      targets.carbs_target_g,
      targets.protein_target_g,
      targets.fat_target_g,
      targets.hydration_target_ml,
      toJson(meals),
      optionalString(body.coach_notes),
    ],
  );

  return NextResponse.json(plan, { status: 201 });
});
