export type FootballPosition = "GK" | "CB" | "FB" | "CDM" | "CM" | "CAM" | "WINGER" | "ST";
export type SessionIntensity = "low" | "moderate" | "high" | "match";
export type TrainingPhase = "pre_season" | "in_season" | "recovery" | "off_season";
export type AthleticGoal = "performance" | "muscle_gain" | "fat_loss" | "recovery" | "maintenance";
export type MealTimingType =
  | "pre_training"
  | "intra_training"
  | "post_training"
  | "pre_match"
  | "daily_hydration"
  | "supplements";

const POSITION_EXPENDITURE_FACTOR: Record<FootballPosition, number> = {
  GK: 1.45,
  CB: 1.6,
  FB: 1.75,
  CDM: 1.72,
  CM: 1.78,
  CAM: 1.72,
  WINGER: 1.76,
  ST: 1.68,
};

const SESSION_CARB_G_PER_KG: Record<SessionIntensity, number> = {
  low: 4.5,
  moderate: 6.0,
  high: 7.5,
  match: 8.5,
};

function roundInt(value: number): number {
  return Math.round(value);
}

export type NutritionTargets = {
  daily_calorie_target: number;
  carbs_target_g: number;
  protein_target_g: number;
  fat_target_g: number;
  hydration_target_ml: number;
};

export function calculatePlayerNutritionTargets(input: {
  age: number;
  weight_kg: number;
  height_cm: number;
  position: FootballPosition;
  weekly_sessions: number;
  training_phase: TrainingPhase;
  athletic_goal: AthleticGoal;
  session_intensity?: SessionIntensity;
}): NutritionTargets {
  const sessionIntensity = input.session_intensity ?? "moderate";

  const bmr = 10.0 * input.weight_kg + 6.25 * input.height_cm - 5.0 * input.age + 5.0;
  let activityFactor = POSITION_EXPENDITURE_FACTOR[input.position] ?? 1.68;

  if (input.weekly_sessions >= 7) activityFactor += 0.08;
  else if (input.weekly_sessions <= 2) activityFactor -= 0.1;

  if (input.training_phase === "pre_season") activityFactor += 0.08;
  else if (input.training_phase === "off_season") activityFactor -= 0.12;

  let tdee = bmr * activityFactor;
  if (input.athletic_goal === "muscle_gain") tdee += 300;
  else if (input.athletic_goal === "fat_loss") tdee -= 350;

  const carbsG = roundInt(input.weight_kg * SESSION_CARB_G_PER_KG[sessionIntensity]);
  const proteinPerKg =
    input.athletic_goal === "muscle_gain" || input.athletic_goal === "fat_loss" || input.athletic_goal === "recovery"
      ? 2.0
      : 1.8;
  const proteinG = roundInt(input.weight_kg * proteinPerKg);

  const remainingKcal = Math.max(tdee - (carbsG * 4 + proteinG * 4), tdee * 0.22);
  const fatG = roundInt(remainingKcal / 9.0);
  const totalCalories = roundInt(carbsG * 4 + proteinG * 4 + fatG * 9);

  const hydrationMl = roundInt(
    input.weight_kg * 35.0 + (sessionIntensity === "high" || sessionIntensity === "match" ? 700 : 400),
  );

  return {
    daily_calorie_target: totalCalories,
    carbs_target_g: carbsG,
    protein_target_g: proteinG,
    fat_target_g: fatG,
    hydration_target_ml: hydrationMl,
  };
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function fmtTime(dt: string | Date | null | undefined, offsetMinutes: number, fallback: string): string {
  if (dt === null || dt === undefined) return fallback;
  const date = dt instanceof Date ? new Date(dt.getTime()) : new Date(dt);
  if (Number.isNaN(date.getTime())) return fallback;
  date.setUTCMinutes(date.getUTCMinutes() + offsetMinutes);
  return `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}`;
}

export type MealRecommendation = {
  timing_type: MealTimingType;
  scheduled_time: string;
  window_label: string;
  carbs_g: number;
  protein_g: number;
  fat_g: number;
  fluid_ml: number;
  suggested_foods: string[];
  rationale: string;
};

export function generateSessionNutritionPlan(input: {
  weight_kg: number;
  targets: NutritionTargets;
  session_type: SessionIntensity;
  session_time?: string | Date | null;
  match_time?: string | Date | null;
  allergies?: string[];
  food_preferences?: string[];
}): MealRecommendation[] {
  const allergiesLower = new Set((input.allergies ?? []).map((item) => item.toLowerCase()));
  const dairyFree = ["dairy", "lactose", "cow_milk_allergy"].some((item) => allergiesLower.has(item));

  const postProteinFoods = dairyFree
    ? ["Plant protein isolate shake", "Banana", "Rice cakes with honey"]
    : ["Whey protein isolate shake (25-30g)", "Banana", "Oats or white rice"];

  const isHighOrMatch = input.session_type === "high" || input.session_type === "match";

  const recommendations: MealRecommendation[] = [
    {
      timing_type: "pre_training",
      scheduled_time: fmtTime(input.session_time, -150, "14:30"),
      window_label: "2.5-3 hours before training",
      carbs_g: roundInt(input.weight_kg * 1.5),
      protein_g: roundInt(input.weight_kg * 0.35),
      fat_g: 12,
      fluid_ml: 500,
      suggested_foods: ["Grilled chicken breast", "Basmati rice or pasta", "Steamed vegetables"],
      rationale: "Top up muscle and liver glycogen while avoiding GI distress during pitch work.",
    },
    {
      timing_type: "intra_training",
      scheduled_time: fmtTime(input.session_time, 45, "17:45"),
      window_label: "During session (if > 60 min or high intensity)",
      carbs_g: isHighOrMatch ? 30 : 15,
      protein_g: 0,
      fat_g: 0,
      fluid_ml: 600,
      suggested_foods: ["Isotonic carbohydrate-electrolyte drink (6% CHO)", "Dates or energy gel if needed"],
      rationale: "Maintain blood glucose and sprint repeatability in final 30 minutes.",
    },
    {
      timing_type: "post_training",
      scheduled_time: fmtTime(input.session_time, 120, "19:00"),
      window_label: "Within 30-45 min post-session",
      carbs_g: roundInt(input.weight_kg * 1.1),
      protein_g: roundInt(input.weight_kg * 0.4),
      fat_g: 10,
      fluid_ml: 750,
      suggested_foods: postProteinFoods,
      rationale: "Accelerate glycogen resynthesis and stimulate muscle protein synthesis.",
    },
    {
      timing_type: "daily_hydration",
      scheduled_time: "08:00-21:00",
      window_label: "Spread steadily across the day",
      carbs_g: 0,
      protein_g: 0,
      fat_g: 0,
      fluid_ml: input.targets.hydration_target_ml,
      suggested_foods: ["Water", "Electrolyte tabs around training", "Soup/broth with dinner"],
      rationale: "Target pale-yellow urine and <1.5% body-mass fluid deficit.",
    },
    {
      timing_type: "supplements",
      scheduled_time: fmtTime(input.session_time, 120, "19:00"),
      window_label: "Aligned with BetterFit Supplement Plan",
      carbs_g: 0,
      protein_g: 25,
      fat_g: 3,
      fluid_ml: 300,
      suggested_foods: ["Creatine 3-5g + Whey (if cleared)", "Omega-3 with dinner", "Magnesium before sleep"],
      rationale: "Evidence-based ergogenic & recovery support synced with meals.",
    },
  ];

  if (input.match_time !== null && input.match_time !== undefined) {
    recommendations.unshift({
      timing_type: "pre_match",
      scheduled_time: fmtTime(input.match_time, -210, "12:30"),
      window_label: "3.5 hours before kickoff",
      carbs_g: roundInt(input.weight_kg * 2.2),
      protein_g: roundInt(input.weight_kg * 0.35),
      fat_g: 10,
      fluid_ml: 600,
      suggested_foods: ["Pasta or white rice", "Lean poultry or fish", "Fruit compote / honey toast"],
      rationale: "Maximize pre-match muscle glycogen stores with low fiber/fat for rapid gastric emptying.",
    });
  } else if (input.session_type === "match") {
    recommendations.unshift({
      timing_type: "pre_match",
      scheduled_time: fmtTime(input.match_time, -210, "12:30"),
      window_label: "3.5 hours before kickoff",
      carbs_g: roundInt(input.weight_kg * 2.2),
      protein_g: roundInt(input.weight_kg * 0.35),
      fat_g: 10,
      fluid_ml: 600,
      suggested_foods: ["Pasta or white rice", "Lean poultry or fish", "Fruit compote / honey toast"],
      rationale: "Maximize pre-match muscle glycogen stores with low fiber/fat for rapid gastric emptying.",
    });
  }

  if (input.food_preferences && input.food_preferences.length > 0) {
    recommendations[0].suggested_foods.push(`Preferred options: ${input.food_preferences.slice(0, 3).join(", ")}`);
  }

  return recommendations;
}
