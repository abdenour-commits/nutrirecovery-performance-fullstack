import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { asNumber, HttpError, optionalString, readBody, toJson, todayString, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import { computeAcwr, computeReadinessScore, evaluateFatigueAlert } from "@/lib/services/readiness";

export const dynamic = "force-dynamic";

type SessionRow = { session_date: Date; internal_load_au: number; rpe: number };

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const targetPlayerId = optionalString(body.player_id) ?? user.id;
  ensurePlayerOrStaffAccess(user, targetPlayerId);

  const checkinDate = optionalString(body.checkin_date, todayString()) as string;
  const checkinTime = optionalString(body.checkin_time, "08:00:00") as string;

  const sleepHours = asNumber(body.sleep_hours, NaN);
  if (Number.isNaN(sleepHours) || sleepHours < 0 || sleepHours > 24) {
    throw new HttpError(422, "sleep_hours must be between 0 and 24");
  }
  const sleepQuality = Math.trunc(asNumber(body.sleep_quality, NaN));
  const fatigueScore = Math.trunc(asNumber(body.fatigue_score, NaN));
  const domsScore = Math.trunc(asNumber(body.doms_score, NaN));
  if ([sleepQuality, fatigueScore, domsScore].some((value) => Number.isNaN(value) || value < 1 || value > 10)) {
    throw new HttpError(422, "sleep_quality, fatigue_score and doms_score must be 1-10");
  }
  const hydrationScore = Math.trunc(asNumber(body.hydration_score, 7));
  const stressScore = Math.trunc(asNumber(body.stress_score, 3));

  const sessions = await query<SessionRow>(
    "select session_date, internal_load_au, rpe from public.training_sessions where player_id = $1 order by session_date desc",
    [targetPlayerId],
  );
  const acwr = computeAcwr(sessions);
  const recentRpe = sessions.length > 0 ? Number(sessions[0].rpe) : null;

  const readiness = computeReadinessScore({
    sleep_hours: sleepHours,
    sleep_quality: sleepQuality,
    fatigue_score: fatigueScore,
    doms_score: domsScore,
    hydration_score: hydrationScore,
    stress_score: stressScore,
    acwr_ratio: acwr,
  });

  const existing = await one<{ id: string }>(
    "select id from public.daily_checkins where player_id = $1 and checkin_date = $2",
    [targetPlayerId, checkinDate],
  );

  let checkin;
  if (!existing) {
    checkin = await one(
      `insert into public.daily_checkins
         (player_id, checkin_date, checkin_time, sleep_hours, sleep_quality, fatigue_score, doms_score,
          hydration_score, stress_score, mood_notes, readiness_score, readiness_status, readiness_breakdown)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)
       returning *`,
      [
        targetPlayerId,
        checkinDate,
        checkinTime,
        sleepHours,
        sleepQuality,
        fatigueScore,
        domsScore,
        hydrationScore,
        stressScore,
        optionalString(body.mood_notes),
        readiness.readiness_score,
        readiness.readiness_status,
        toJson(readiness.breakdown),
      ],
    );
  } else {
    checkin = await one(
      `update public.daily_checkins set
         checkin_time = $2, sleep_hours = $3, sleep_quality = $4, fatigue_score = $5, doms_score = $6,
         hydration_score = $7, stress_score = $8, mood_notes = $9, readiness_score = $10,
         readiness_status = $11, readiness_breakdown = $12::jsonb, updated_at = now()
       where id = $1 returning *`,
      [
        existing.id,
        checkinTime,
        sleepHours,
        sleepQuality,
        fatigueScore,
        domsScore,
        hydrationScore,
        stressScore,
        optionalString(body.mood_notes),
        readiness.readiness_score,
        readiness.readiness_status,
        toJson(readiness.breakdown),
      ],
    );
  }

  const alertEval = evaluateFatigueAlert({
    readiness_score: readiness.readiness_score,
    sleep_hours: sleepHours,
    fatigue_score: fatigueScore,
    doms_score: domsScore,
    recent_rpe: recentRpe,
    acwr_ratio: acwr,
  });

  let alert = null;
  if (alertEval) {
    alert = await one(
      `insert into public.fatigue_alerts
         (player_id, checkin_id, alert_date, severity, trigger_reasons, acwr_ratio, recommended_action)
       values ($1,$2,$3,$4,$5::jsonb,$6,$7)
       returning *`,
      [
        targetPlayerId,
        checkin?.id ?? null,
        checkinDate,
        alertEval.severity,
        toJson(alertEval.trigger_reasons),
        alertEval.acwr_ratio,
        alertEval.recommended_action,
      ],
    );
  }

  return NextResponse.json(
    { checkin, triggered_alert: alert, coach_decision_hint: readiness.coach_decision_hint },
    { status: 201 },
  );
});
