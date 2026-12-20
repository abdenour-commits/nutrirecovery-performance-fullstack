import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, scalar } from "@/lib/db";
import { asBoolean, asNumber, optionalString, readBody, required, todayString, toJson, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);

  const body = await readBody(req);
  const totalCheckins = Number((await scalar<number>("select count(*) from public.daily_checkins")) ?? 0);
  const totalAlerts = Number((await scalar<number>("select count(*) from public.fatigue_alerts")) ?? 0);

  const evaluation = await one(
    `insert into public.pilot_evaluations
       (team_id, evaluator_id, evaluation_date, coach_time_saved_minutes, player_adherence_rate,
        pre_match_decisions_improved, technology_adoption_score, coach_feedback, metrics_snapshot)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
     returning *`,
    [
      required(body, "team_id"),
      user.id,
      optionalString(body.evaluation_date, todayString()),
      Math.trunc(asNumber(body.coach_time_saved_minutes, 0)),
      asNumber(body.player_adherence_rate, 0),
      asBoolean(body.pre_match_decisions_improved, true),
      Math.trunc(asNumber(body.technology_adoption_score, 0)),
      optionalString(body.coach_feedback),
      toJson({ total_checkins_recorded: totalCheckins, total_fatigue_alerts: totalAlerts }),
    ],
  );

  return NextResponse.json(evaluation, { status: 201 });
});
