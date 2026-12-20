import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { query } from "@/lib/db";
import { round, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";
import { computeAcwr } from "@/lib/services/readiness";

export const dynamic = "force-dynamic";

type SessionRow = { session_date: Date; internal_load_au: number };
type TestRow = {
  vertical_jump_cm: number | null;
  sprint_10m_sec: number | null;
  sprint_20m_sec: number | null;
  strength_score: number | null;
};

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { player_id: playerId } = await ctx.params;
  ensurePlayerOrStaffAccess(user, playerId);
  const seasonId = req.nextUrl.searchParams.get("season_id");

  const sessQuery = seasonId
    ? query<SessionRow>(
        "select * from public.training_sessions where player_id = $1 and season_id = $2 order by session_date desc",
        [playerId, seasonId],
      )
    : query<SessionRow>(
        "select * from public.training_sessions where player_id = $1 order by session_date desc",
        [playerId],
      );
  const testQuery = seasonId
    ? query<TestRow & Record<string, unknown>>(
        "select * from public.performance_tests where player_id = $1 and season_id = $2 order by tested_at desc",
        [playerId, seasonId],
      )
    : query<TestRow & Record<string, unknown>>(
        "select * from public.performance_tests where player_id = $1 order by tested_at desc",
        [playerId],
      );
  const videoQuery = seasonId
    ? query(
        "select * from public.video_analyses where player_id = $1 and season_id = $2 order by recorded_at desc",
        [playerId, seasonId],
      )
    : query("select * from public.video_analyses where player_id = $1 order by recorded_at desc", [playerId]);
  const checkinQuery = query<{ readiness_score: number }>(
    "select readiness_score from public.daily_checkins where player_id = $1",
    [playerId],
  );

  const [sessions, tests, videos, checkins] = await Promise.all([
    sessQuery,
    testQuery,
    videoQuery,
    checkinQuery,
  ]);

  const totalLoad = sessions.reduce((sum, session) => sum + Number(session.internal_load_au), 0);
  const weeklyAvgLoad = sessions.length > 0 ? round(totalLoad / Math.max(1.0, sessions.length / 5.0), 2) : 0.0;
  const acwr = computeAcwr(sessions);

  const jumps = tests.filter((test) => test.vertical_jump_cm !== null).map((test) => Number(test.vertical_jump_cm));
  const sprints10 = tests.filter((test) => test.sprint_10m_sec !== null).map((test) => Number(test.sprint_10m_sec));
  const sprints20 = tests.filter((test) => test.sprint_20m_sec !== null).map((test) => Number(test.sprint_20m_sec));
  const strengths = tests.filter((test) => test.strength_score !== null).map((test) => Number(test.strength_score));
  const readinessValues = checkins.map((checkin) => Number(checkin.readiness_score));

  return NextResponse.json({
    player_id: playerId,
    season_id: seasonId,
    total_sessions: sessions.length,
    weekly_average_load_au: weeklyAvgLoad,
    acwr_ratio: acwr,
    latest_vertical_jump_cm: jumps.length > 0 ? jumps[0] : null,
    best_sprint_10m_sec: sprints10.length > 0 ? Math.min(...sprints10) : null,
    best_sprint_20m_sec: sprints20.length > 0 ? Math.min(...sprints20) : null,
    latest_strength_score: strengths.length > 0 ? strengths[0] : null,
    average_readiness_score:
      readinessValues.length > 0
        ? round(readinessValues.reduce((sum, value) => sum + value, 0) / readinessValues.length, 2)
        : null,
    checkin_compliance_rate: Math.min(100.0, round((checkins.length / 30.0) * 100.0, 1)),
    tests,
    video_analyses: videos,
  });
});
