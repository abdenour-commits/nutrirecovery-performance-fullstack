import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asBoolean, asObject, optionalString, readBody, required, toJson, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "admin")(user);

  const body = await readBody(req);
  const match = await one(
    `insert into public.matches
       (team_id, season_id, opponent, match_datetime, is_home, competition, minutes_played_by_player)
     values ($1,$2,$3,$4,$5,$6,$7::jsonb)
     returning *`,
    [
      required(body, "team_id"),
      optionalString(body.season_id),
      required(body, "opponent"),
      required(body, "match_datetime"),
      asBoolean(body.is_home, true),
      optionalString(body.competition, "League"),
      toJson(asObject(body.minutes_played_by_player)),
    ],
  );

  return NextResponse.json(match, { status: 201 });
});
