import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { HttpError, todayString, utcStartOfToday, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { player_id: playerId } = await ctx.params;
  ensurePlayerOrStaffAccess(user, playerId);

  const profile = await one<{ full_name: string }>("select full_name from public.profiles where id = $1", [playerId]);
  if (!profile) {
    throw new HttpError(404, "Player not found");
  }

  const today = todayString();
  const todayStart = utcStartOfToday();

  const latestCheckin = await one(
    "select * from public.daily_checkins where player_id = $1 order by checkin_date desc limit 1",
    [playerId],
  );
  const nutritionProfile = await one<{ hydration_target_ml: number | null }>(
    "select hydration_target_ml from public.nutrition_profiles where player_id = $1",
    [playerId],
  );
  const hydrationTarget =
    nutritionProfile && nutritionProfile.hydration_target_ml ? nutritionProfile.hydration_target_ml : 3000;
  const hydration = await one<{ total: number }>(
    "select coalesce(sum(amount_ml), 0) as total from public.hydration_logs where player_id = $1 and logged_at >= $2",
    [playerId, todayStart],
  );
  const todayPlan = await one(
    "select * from public.nutrition_plans where player_id = $1 and plan_date = $2 order by created_at desc limit 1",
    [playerId, today],
  );
  const todayRx = await one(
    `select * from public.player_recovery_prescriptions
      where player_id = $1 and prescription_date = $2 order by created_at desc limit 1`,
    [playerId, today],
  );
  const supplements = await query(
    "select * from public.player_supplement_plans where player_id = $1 and is_active = true",
    [playerId],
  );
  const openAlerts = await query(
    "select * from public.fatigue_alerts where player_id = $1 and acknowledged_at is null order by alert_date desc",
    [playerId],
  );

  return NextResponse.json({
    player_id: playerId,
    full_name: profile.full_name,
    today,
    latest_checkin: latestCheckin,
    today_hydration_ml: Number(hydration?.total ?? 0),
    hydration_target_ml: hydrationTarget,
    today_nutrition_plan: todayPlan,
    today_recovery_prescription: todayRx,
    active_supplements: supplements,
    open_fatigue_alerts: openAlerts,
  });
});
