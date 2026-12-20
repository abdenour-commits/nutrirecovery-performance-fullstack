import { round } from "@/lib/http";

import type { AthleticGoal } from "./nutrition";

export type SupplementRow = {
  id: string;
  slug: string;
  name: string;
  administration_method: string;
  requires_loading: boolean;
  loading_protocol: string | null;
  timing_windows: Array<Record<string, unknown>> | null;
  studied_duration: string;
  caution_conditions: string[] | null;
  evidence_grade: string;
  scientific_references: string[] | null;
  standard_dose_description: string;
};

export type SupplementInteractionRow = {
  supplement_id: string;
  interacts_with: string;
  severity: string;
  clinical_note: string;
  requires_specialist_review: boolean;
};

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function shiftHhmm(hhmm: string, offsetMinutes: number): string {
  const [hours, minutes] = hhmm.split(":").map((part) => Number(part));
  const date = new Date(Date.UTC(2000, 0, 1, Number.isFinite(hours) ? hours : 0, Number.isFinite(minutes) ? minutes : 0));
  date.setUTCMinutes(date.getUTCMinutes() + offsetMinutes);
  return `${pad2(date.getUTCHours())}:${pad2(date.getUTCMinutes())}`;
}

export type SmartDosageSchedule = {
  supplement_name: string;
  slug: string;
  suggested_dose: string;
  administration_method: string;
  requires_loading: boolean;
  loading_protocol: string | null;
  scheduled_times: Array<{ time: string; anchor: string; label: string }>;
  studied_duration: string;
  caution_conditions: string[];
  evidence_grade: string;
  scientific_references: string[];
};

export function computeSmartDosageSchedule(input: {
  supplement: SupplementRow;
  weight_kg: number;
  training_time?: string | null;
  match_time?: string | null;
  sleep_time?: string;
  include_loading_phase?: boolean;
}): SmartDosageSchedule {
  const supplement = input.supplement;
  const slug = supplement.slug;
  let calculatedDose: string;

  if (slug === "whey-protein") {
    const doseG = Math.round(input.weight_kg * 0.35);
    calculatedDose = `${doseG}g whey protein isolate per serving (~${Math.round(doseG * 0.85)}g protein)`;
  } else if (slug === "creatine-monohydrate") {
    const maintG = round(Math.max(3.0, Math.min(5.0, input.weight_kg * 0.05)), 1);
    if (input.include_loading_phase) {
      const loadTotal = round(input.weight_kg * 0.3, 1);
      calculatedDose = `Loading (5-7 days): ${loadTotal}g/day in 4 divided doses; then ${maintG}g/day maintenance`;
    } else {
      calculatedDose = `${maintG}g/day maintenance (no loading required; saturates in ~28 days)`;
    }
  } else if (slug === "magnesium") {
    const mgDose = Math.round(Math.round(Math.min(400, Math.max(300, input.weight_kg * 5.0)) / 50) * 50);
    calculatedDose = `${mgDose} mg elemental magnesium (bisglycinate)`;
  } else if (slug === "omega-3") {
    calculatedDose = "2500 mg combined EPA+DHA/day";
  } else if (slug === "caffeine") {
    const mg = Math.round(input.weight_kg * 3.0);
    calculatedDose = `${mg} mg (3 mg/kg body weight)`;
  } else if (slug === "vitamin-d3") {
    calculatedDose = "2000-4000 IU/day (adjust to serum 25(OH)D blood test)";
  } else {
    calculatedDose = supplement.standard_dose_description;
  }

  const sleepTime = input.sleep_time ?? "23:00";
  const scheduledTimes: Array<{ time: string; anchor: string; label: string }> = [];
  for (const window of supplement.timing_windows ?? []) {
    const anchor = String(window.anchor ?? "morning");
    const offset = Number(window.offset_minutes ?? 0);
    const label = String(window.label ?? "Daily dose");
    let clockTime: string;

    if ((anchor === "post_training" || anchor === "pre_training") && input.training_time) {
      clockTime = shiftHhmm(input.training_time, offset + (anchor === "post_training" ? 90 : 0));
    } else if ((anchor === "pre_match" || anchor === "post_match") && input.match_time) {
      clockTime = shiftHhmm(input.match_time, offset + (anchor === "post_match" ? 110 : 0));
    } else if (anchor === "bedtime") {
      clockTime = shiftHhmm(sleepTime, offset);
    } else if (anchor === "breakfast") {
      clockTime = "08:30";
    } else if (anchor === "dinner") {
      clockTime = "20:30";
    } else {
      clockTime = "09:00";
    }

    scheduledTimes.push({ time: clockTime, anchor, label });
  }

  return {
    supplement_name: supplement.name,
    slug: supplement.slug,
    suggested_dose: calculatedDose,
    administration_method: supplement.administration_method,
    requires_loading: Boolean(supplement.requires_loading),
    loading_protocol: supplement.loading_protocol,
    scheduled_times: scheduledTimes,
    studied_duration: supplement.studied_duration,
    caution_conditions: [...(supplement.caution_conditions ?? [])],
    evidence_grade: supplement.evidence_grade,
    scientific_references: [...(supplement.scientific_references ?? [])],
  };
}

export type SupplementAssessmentResult = {
  recommended_supplements: Array<Record<string, unknown>>;
  interactions_detected: Array<Record<string, unknown>>;
  requires_specialist_review: boolean;
};

export function evaluateSupplementNecessity(input: {
  age: number;
  weight_kg: number;
  weekly_training_volume_hours: number;
  athletic_goal: AthleticGoal;
  allergies: string[];
  medications: string[];
  health_conditions: string[];
  blood_tests: Record<string, number>;
  supplements: SupplementRow[];
  interactions: SupplementInteractionRow[];
  training_time?: string;
  sleep_time?: string;
}): SupplementAssessmentResult {
  const allergiesNorm = new Set(input.allergies.map((item) => item.toLowerCase().trim()));
  const medsNorm = new Set(input.medications.map((item) => item.toLowerCase().trim()));
  const conditionsNorm = new Set(input.health_conditions.map((item) => item.toLowerCase().trim()));

  const recommended: Array<Record<string, unknown>> = [];
  const interactionsDetected: Array<Record<string, unknown>> = [];
  let requiresSpecialistReview = Boolean(medsNorm.size || conditionsNorm.size || input.age < 18);

  const vitD = input.blood_tests.vitamin_d_ng_ml;
  const magnesiumVal = input.blood_tests.magnesium_mmol_l;
  const ferritin = input.blood_tests.ferritin_ng_ml;
  if (ferritin !== undefined && ferritin !== null && ferritin < 30) requiresSpecialistReview = true;
  if (vitD !== undefined && vitD !== null && vitD < 30) requiresSpecialistReview = true;

  const interactionsBySupp = new Map<string, SupplementInteractionRow[]>();
  for (const interaction of input.interactions) {
    const key = String(interaction.supplement_id);
    const bucket = interactionsBySupp.get(key) ?? [];
    bucket.push(interaction);
    interactionsBySupp.set(key, bucket);
  }

  for (const supp of input.supplements) {
    const slug = supp.slug;
    const reasons: string[] = [];

    if (
      slug === "whey-protein" &&
      (input.weekly_training_volume_hours >= 6 ||
        ["muscle_gain", "recovery", "performance"].includes(input.athletic_goal))
    ) {
      reasons.push("Supports post-session muscle protein synthesis under high football training volume.");
    } else if (
      slug === "creatine-monohydrate" &&
      input.age >= 18 &&
      ["performance", "muscle_gain", "recovery"].includes(input.athletic_goal)
    ) {
      reasons.push("Grade-A ergogenic support for repeated sprint ability and strength power in football.");
    } else if (
      slug === "omega-3" &&
      (input.weekly_training_volume_hours >= 6 || ["recovery", "performance"].includes(input.athletic_goal))
    ) {
      reasons.push("Supports inflammation modulation and DOMS recovery across dense match weeks.");
    } else if (
      slug === "magnesium" &&
      (input.weekly_training_volume_hours >= 5 ||
        (magnesiumVal !== undefined && magnesiumVal !== null && magnesiumVal < 0.8) ||
        input.athletic_goal === "recovery")
    ) {
      reasons.push("Supports neuromuscular relaxation, cramp prevention, and sleep quality.");
    } else if (slug === "vitamin-d3" && vitD !== undefined && vitD !== null && vitD < 30) {
      reasons.push(`Serum 25(OH)D is low (${vitD} ng/mL < 30 ng/mL).`);
    } else {
      continue;
    }

    const cautionsHit = (supp.caution_conditions ?? []).filter((condition) => {
      const normalized = condition.toLowerCase();
      return allergiesNorm.has(normalized) || conditionsNorm.has(normalized);
    });

    const suppInteractions = interactionsBySupp.get(String(supp.id)) ?? [];
    const matchedInteractions: Array<Record<string, unknown>> = [];
    for (const interaction of suppInteractions) {
      if (medsNorm.has(interaction.interacts_with.toLowerCase())) {
        const record = {
          supplement: supp.name,
          interacts_with: interaction.interacts_with,
          severity: interaction.severity,
          clinical_note: interaction.clinical_note,
          requires_specialist_review: interaction.requires_specialist_review,
        };
        matchedInteractions.push(record);
        interactionsDetected.push(record);
        if (interaction.requires_specialist_review) requiresSpecialistReview = true;
      }
    }

    if (cautionsHit.length > 0) {
      requiresSpecialistReview = true;
      interactionsDetected.push({
        supplement: supp.name,
        interacts_with: cautionsHit.join(", "),
        severity: "high",
        clinical_note: `Contraindicated or requires caution due to player allergy/condition: ${cautionsHit.join(", ")}`,
        requires_specialist_review: true,
      });
      continue;
    }

    const schedule = computeSmartDosageSchedule({
      supplement: supp,
      weight_kg: input.weight_kg,
      training_time: input.training_time,
      sleep_time: input.sleep_time,
    });

    recommended.push({
      supplement_id: String(supp.id),
      slug: supp.slug,
      name: supp.name,
      necessity_reasons: reasons,
      suggested_dose: schedule.suggested_dose,
      administration_method: schedule.administration_method,
      scheduled_times: schedule.scheduled_times,
      evidence_grade: supp.evidence_grade,
      caution_flags: matchedInteractions.map((item) => String(item.clinical_note)),
    });
  }

  return {
    recommended_supplements: recommended,
    interactions_detected: interactionsDetected,
    requires_specialist_review: requiresSpecialistReview,
  };
}
