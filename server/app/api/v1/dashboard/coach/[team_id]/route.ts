import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { HttpError, round, todayString, utcStartOfToday, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

type MembershipRow = { player_id: string; position: string | null; jersey_number: number | null };

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "admin")(user);
  const { team_id: teamId } = await ctx.params;

  const team = await one<{ id: string; name: string }>("select id, name from public.teams where id = $1", [teamId]);
  if (!team) {
    throw new HttpError(404, "Team not found");
  }

  const today = todayString();
  const todayStart = utcStartOfToday();
  const weekAgo = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000);

  const memberships = await query<MembershipRow>(
    "select player_id, position, jersey_number from public.team_memberships where team_id = $1 and is_active = true",
    [teamId],
  );

  const cards: Array<Record<string, unknown>> = [];
  const readinessScores: number[] = [];
  let checkedInToday = 0;
  let needingAttention = 0;

  for (const membership of memberships) {
    const player = await one<{ id: string; full_name: string }>(
      "select id, full_name from public.profiles where id = $1",
      [membership.player_id],
    );
    if (!player) continue;

    const latestCheckin = await one<{
      checkin_date: string;
      readiness_score: number | null;
      readiness_status: string | null;
      sleep_hours: number | null;
    }>(
      `select checkin_date, readiness_score, readiness_status, sleep_hours
         from public.daily_checkins where player_id = $1 order by checkin_date desc limit 1`,
      [player.id],
    );
    if (latestCheckin && latestCheckin.checkin_date === today) {
      checkedInToday += 1;
    }

    const readinessVal =
      latestCheckin && latestCheckin.readiness_score !== null ? Number(latestCheckin.readiness_score) : null;
    const readinessStatus = latestCheckin?.readiness_status ?? null;
    if (readinessVal !== null) readinessScores.push(readinessVal);

    const nutritionProfile = await one<{ hydration_target_ml: number | null }>(
      "select hydration_target_ml from public.nutrition_profiles where player_id = $1",
      [player.id],
    );
    const hydrationTarget =
      nutritionProfile && nutritionProfile.hydration_target_ml ? nutritionProfile.hydration_target_ml : 3000;
    const hydration = await one<{ total: number }>(
      "select coalesce(sum(amount_ml), 0) as total from public.hydration_logs where player_id = $1 and logged_at >= $2",
      [player.id, todayStart],
    );
    const todayHydration = Number(hydration?.total ?? 0);

    const weeklyLoadRow = await one<{ total: number | null }>(
      `select coalesce(sum(internal_load_au), 0) as total from public.training_sessions
        where player_id = $1 and session_date >= $2`,
      [player.id, weekAgo],
    );
    const weeklyLoad = Number(weeklyLoadRow?.total ?? 0);

    const openAlert = await one<{ severity: string }>(
      `select severity from public.fatigue_alerts
        where player_id = $1 and acknowledged_at is null order by created_at desc limit 1`,
      [player.id],
    );

    if ((readinessVal !== null && readinessVal < 60) || openAlert !== null) {
      needingAttention += 1;
    }

    let starterRec: string;
    if (readinessVal === null) starterRec = "Awaiting morning check-in";
    else if (readinessVal >= 78) starterRec = "Starter ready (full 90 min)";
    else if (readinessVal >= 60) starterRec = "Available (monitor workload)";
    else starterRec = "Rotate / Limit minutes";

    cards.push({
      player_id: player.id,
      full_name: player.full_name,
      position: membership.position,
      jersey_number: membership.jersey_number,
      latest_readiness_score: readinessVal,
      readiness_status: readinessStatus,
      sleep_hours: latestCheckin && latestCheckin.sleep_hours !== null ? Number(latestCheckin.sleep_hours) : null,
      hydration_progress_pct: round(Math.min(100, (todayHydration / hydrationTarget) * 100), 1),
      weekly_load_au: round(weeklyLoad, 1),
      open_alert_severity: openAlert?.severity ?? null,
      match_starter_recommendation: starterRec,
    });
  }

  const totalPlayers = cards.length;
  const compliance = totalPlayers > 0 ? round((checkedInToday / totalPlayers) * 100.0, 1) : 0.0;
  const avgReadiness =
    readinessScores.length > 0
      ? round(readinessScores.reduce((sum, value) => sum + value, 0) / readinessScores.length, 2)
      : null;

  return NextResponse.json({
    team_id: team.id,
    team_name: team.name,
    date: today,
    total_players: totalPlayers,
    checkin_compliance_rate: compliance,
    average_readiness_score: avgReadiness,
    players_needing_attention: needingAttention,
    player_cards: cards,
  });
});
