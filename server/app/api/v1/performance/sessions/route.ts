import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asNumber, HttpError, optionalString, readBody, required, round, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const playerId = required<string>(body, "player_id");
  ensurePlayerOrStaffAccess(user, playerId);

  const durationMinutes = Math.trunc(asNumber(body.duration_minutes, 0));
  const rpe = asNumber(body.rpe, 0);
  if (durationMinutes <= 5 || durationMinutes > 300) {
    throw new HttpError(422, "duration_minutes must be between 5 and 300");
  }
  if (rpe < 1 || rpe > 10) {
    throw new HttpError(422, "rpe must be between 1 and 10");
  }

  const internalLoad = round(durationMinutes * rpe, 2);
  const session = await one(
    `insert into public.training_sessions
       (team_id, player_id, season_id, session_date, session_type, intensity, duration_minutes, rpe,
        internal_load_au, coach_notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     returning *`,
    [
      optionalString(body.team_id),
      playerId,
      optionalString(body.season_id),
      optionalString(body.session_date, new Date().toISOString()),
      required(body, "session_type"),
      optionalString(body.intensity, "moderate"),
      durationMinutes,
      rpe,
      internalLoad,
      optionalString(body.coach_notes),
    ],
  );

  return NextResponse.json(session, { status: 201 });
});
