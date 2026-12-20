import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { optionalNumber, optionalString, readBody, required, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const playerId = required<string>(body, "player_id");
  ensurePlayerOrStaffAccess(user, playerId);

  const test = await one(
    `insert into public.performance_tests
       (player_id, season_id, recorded_by, tested_at, vertical_jump_cm, sprint_10m_sec, sprint_20m_sec,
        strength_score, rpe, doms, sleep_quality, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
     returning *`,
    [
      playerId,
      optionalString(body.season_id),
      user.id,
      optionalString(body.tested_at, new Date().toISOString()),
      optionalNumber(body.vertical_jump_cm),
      optionalNumber(body.sprint_10m_sec),
      optionalNumber(body.sprint_20m_sec),
      optionalNumber(body.strength_score),
      optionalNumber(body.rpe),
      optionalNumber(body.doms),
      optionalNumber(body.sleep_quality),
      optionalString(body.notes),
    ],
  );

  return NextResponse.json(test, { status: 201 });
});
