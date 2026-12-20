import type { SessionIntensity } from "./nutrition";

export type ProtocolCategory =
  | "high_intensity_session"
  | "post_match"
  | "strength_training"
  | "endurance_training"
  | "high_fatigue";

export function selectProtocolCategory(input: {
  readiness_score: number | null;
  session_intensity: SessionIntensity;
  is_match_day_plus_one: boolean;
}): ProtocolCategory {
  if (input.readiness_score !== null && input.readiness_score < 55) return "high_fatigue";
  if (input.is_match_day_plus_one || input.session_intensity === "match") return "post_match";
  if (input.session_intensity === "high") return "high_intensity_session";
  if (input.session_intensity === "moderate") return "endurance_training";
  return "strength_training";
}

export type RecoveryPrescription = {
  sleep_target_hours: number;
  hydration_target_ml: number;
  nutrition_focus: string;
  movement_recovery_plan: Array<{ order: number; activity: string; completed: boolean }>;
};

export function buildDailyRecoveryPrescription(input: {
  weight_kg: number;
  readiness_score: number | null;
  sleep_hours_last_night: number | null;
  doms_score: number | null;
  session_intensity: SessionIntensity;
  is_match_day_plus_one: boolean;
  template_steps?: string[] | null;
}): RecoveryPrescription {
  let baseSleep = 8.5;
  const lowReadiness = input.readiness_score !== null && input.readiness_score < 60;
  const lowSleep = input.sleep_hours_last_night !== null && input.sleep_hours_last_night < 7.0;
  if (lowReadiness || lowSleep) {
    baseSleep = 9.0;
  } else if (input.is_match_day_plus_one) {
    baseSleep = 9.0;
  }

  const highOrMatch = input.session_intensity === "high" || input.session_intensity === "match";
  const hydrationMultiplier = input.is_match_day_plus_one || highOrMatch ? 42 : 36;
  const hydrationTargetMl = Math.round((input.weight_kg * hydrationMultiplier) / 50.0) * 50;

  let nutritionFocus: string;
  if (input.doms_score !== null && input.doms_score >= 7) {
    nutritionFocus =
      "Anti-inflammatory recovery emphasis: 1.2 g/kg carbs post-session, 0.4 g/kg leucine-rich protein, " +
      "tart cherry/berries, and Omega-3 with dinner.";
  } else if (input.is_match_day_plus_one || highOrMatch) {
    nutritionFocus =
      "Glycogen & muscle repair priority: 1.0-1.2 g/kg fast carbs + 30g whey within 30 min, " +
      "plus sodium-rich hydration.";
  } else {
    nutritionFocus = "Balanced maintenance nutrition: 0.35 g/kg protein per meal and steady hydration.";
  }

  let movementPlan: Array<{ order: number; activity: string; completed: boolean }> = [];
  if (input.template_steps && input.template_steps.length > 0) {
    movementPlan = input.template_steps.map((step, index) => ({
      order: index + 1,
      activity: step,
      completed: false,
    }));
  } else {
    movementPlan = [
      { order: 1, activity: "10 min low-intensity cycle or mobility flush", completed: false },
      { order: 2, activity: "10 min lower-body foam rolling (quads, calves, glutes)", completed: false },
      { order: 3, activity: "5 min parasympathetic nasal breathing cooldown", completed: false },
    ];
  }

  if (input.doms_score !== null && input.doms_score >= 7) {
    movementPlan.push({
      order: movementPlan.length + 1,
      activity: "15 min contrast water / compression boots flush",
      completed: false,
    });
  }

  return {
    sleep_target_hours: baseSleep,
    hydration_target_ml: hydrationTargetMl,
    nutrition_focus: nutritionFocus,
    movement_recovery_plan: movementPlan,
  };
}
