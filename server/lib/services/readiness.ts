import { round } from "@/lib/http";

export type ReadinessStatus = "optimal" | "moderate" | "caution" | "rest_recommended";
export type AlertSeverity = "low" | "medium" | "high" | "critical";

export type ReadinessInput = {
  sleep_hours: number;
  sleep_quality: number;
  fatigue_score: number;
  doms_score: number;
  hydration_score?: number;
  stress_score?: number;
  acwr_ratio?: number | null;
};

export type ReadinessResult = {
  readiness_score: number;
  readiness_status: ReadinessStatus;
  coach_decision_hint: string;
  breakdown: Record<string, number>;
};

export function computeReadinessScore(input: ReadinessInput): ReadinessResult {
  const hydration = input.hydration_score ?? 7;
  const stress = input.stress_score ?? 3;

  const sleepDurationPts = Math.min(Math.max(input.sleep_hours / 8.5, 0), 1) * 25.0;
  const sleepQualityPts = ((input.sleep_quality - 1) / 9.0) * 20.0;
  const fatiguePts = ((10 - input.fatigue_score) / 9.0) * 20.0;
  const domsPts = ((10 - input.doms_score) / 9.0) * 18.0;
  const hydrationPts = ((hydration - 1) / 9.0) * 10.0;
  const stressPts = ((10 - stress) / 9.0) * 7.0;

  const rawScore = sleepDurationPts + sleepQualityPts + fatiguePts + domsPts + hydrationPts + stressPts;

  let acwrPenalty = 0;
  if (input.acwr_ratio !== null && input.acwr_ratio !== undefined && input.acwr_ratio > 1.5) {
    acwrPenalty = Math.min((input.acwr_ratio - 1.5) * 20.0, 15.0);
  }

  const finalScore = round(Math.max(0, Math.min(100, rawScore - acwrPenalty)), 2);

  let status: ReadinessStatus;
  let hint: string;
  if (finalScore >= 78) {
    status = "optimal";
    hint = "Full training / match starter cleared.";
  } else if (finalScore >= 60) {
    status = "moderate";
    hint = "Normal session with standard post-session recovery monitoring.";
  } else if (finalScore >= 45) {
    status = "caution";
    hint = "Modify high-speed running volume (-25%) and prioritize recovery prescription.";
  } else {
    status = "rest_recommended";
    hint = "Red zone: active recovery only; consider rotating player out of high-load drills/match.";
  }

  return {
    readiness_score: finalScore,
    readiness_status: status,
    coach_decision_hint: hint,
    breakdown: {
      sleep_duration_pts: round(sleepDurationPts, 2),
      sleep_quality_pts: round(sleepQualityPts, 2),
      fatigue_pts: round(fatiguePts, 2),
      doms_pts: round(domsPts, 2),
      hydration_pts: round(hydrationPts, 2),
      stress_pts: round(stressPts, 2),
      acwr_penalty: round(acwrPenalty, 2),
    },
  };
}

export type SessionLike = {
  session_date: Date | string;
  internal_load_au: number | string;
};

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function computeAcwr(sessions: SessionLike[], referenceDt?: Date): number | null {
  if (!sessions || sessions.length === 0) return null;
  const now = referenceDt ?? new Date();

  const acuteCutoff = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  const chronicCutoff = now.getTime() - 28 * 24 * 60 * 60 * 1000;

  let acuteLoad = 0;
  let chronicLoad = 0;
  for (const session of sessions) {
    const time = toDate(session.session_date).getTime();
    const load = Number(session.internal_load_au);
    if (time >= chronicCutoff) chronicLoad += load;
    if (time >= acuteCutoff) acuteLoad += load;
  }

  const chronicWeeklyAvg = chronicLoad / 4.0;
  if (chronicWeeklyAvg <= 0) return null;
  return round(acuteLoad / chronicWeeklyAvg, 2);
}

export type FatigueAlertResult = {
  severity: AlertSeverity;
  trigger_reasons: string[];
  acwr_ratio: number | null;
  recommended_action: string;
};

export function evaluateFatigueAlert(input: {
  readiness_score: number;
  sleep_hours: number;
  fatigue_score: number;
  doms_score: number;
  recent_rpe?: number | null;
  acwr_ratio?: number | null;
}): FatigueAlertResult | null {
  const reasons: string[] = [];
  let riskPoints = 0;

  if (input.sleep_hours < 6.0) {
    reasons.push(`Insufficient sleep (${input.sleep_hours}h < 6.0h)`);
    riskPoints += 2;
  } else if (input.sleep_hours < 7.0) {
    reasons.push(`Sub-optimal sleep (${input.sleep_hours}h < 7.0h)`);
    riskPoints += 1;
  }

  if (input.fatigue_score >= 8) {
    reasons.push(`High perceived fatigue (${input.fatigue_score}/10)`);
    riskPoints += 2;
  } else if (input.fatigue_score >= 6) {
    reasons.push(`Elevated fatigue (${input.fatigue_score}/10)`);
    riskPoints += 1;
  }

  if (input.doms_score >= 8) {
    reasons.push(`Severe muscle soreness DOMS (${input.doms_score}/10)`);
    riskPoints += 2;
  } else if (input.doms_score >= 6) {
    reasons.push(`Elevated DOMS (${input.doms_score}/10)`);
    riskPoints += 1;
  }

  if (input.recent_rpe !== null && input.recent_rpe !== undefined && input.recent_rpe >= 8.5) {
    reasons.push(`High recent session RPE (${input.recent_rpe}/10)`);
    riskPoints += 1;
  }

  if (input.acwr_ratio !== null && input.acwr_ratio !== undefined && input.acwr_ratio >= 1.5) {
    reasons.push(`Workload spike ACWR=${input.acwr_ratio} (>= 1.5)`);
    riskPoints += 2;
  }

  if (input.readiness_score < 45) {
    reasons.push(`Critical readiness score (${input.readiness_score}/100)`);
    riskPoints += 2;
  } else if (input.readiness_score < 60) {
    reasons.push(`Low readiness score (${input.readiness_score}/100)`);
    riskPoints += 1;
  }

  if (reasons.length === 0) return null;

  let severity: AlertSeverity;
  let action: string;
  if (riskPoints >= 6 || input.readiness_score < 40) {
    severity = "critical";
    action = "Mandate rest/recovery-only day, trigger High Fatigue protocol, and review with medical/specialist.";
  } else if (riskPoints >= 4 || input.readiness_score < 55) {
    severity = "high";
    action = "Reduce high-speed running and plyometrics by 30-50%; prescribe sleep & hydration recovery.";
  } else if (riskPoints >= 2) {
    severity = "medium";
    action = "Monitor closely during warm-up and prioritize post-session recovery protocol.";
  } else {
    severity = "low";
    action = "Encourage early bedtime and electrolyte replenishment.";
  }

  return {
    severity,
    trigger_reasons: reasons,
    acwr_ratio: input.acwr_ratio ?? null,
    recommended_action: action,
  };
}
