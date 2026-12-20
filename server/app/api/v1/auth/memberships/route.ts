import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, optionalNumber, optionalString, readBody, required, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "admin")(user);

  const body = await readBody(req);
  const jersey = optionalNumber(body.jersey_number, null);
  if (jersey !== null && (jersey < 1 || jersey > 99)) {
    throw new HttpError(422, "jersey_number must be between 1 and 99");
  }

  const membership = await one(
    `insert into public.team_memberships (team_id, player_id, season_id, jersey_number, position)
     values ($1, $2, $3, $4, $5)
     returning *`,
    [
      required(body, "team_id"),
      required(body, "player_id"),
      optionalString(body.season_id),
      jersey,
      optionalString(body.position),
    ],
  );

  return NextResponse.json(membership, { status: 201 });
});
