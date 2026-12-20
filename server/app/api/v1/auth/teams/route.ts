import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { optionalString, readBody, required, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "admin")(user);

  const body = await readBody(req);
  const name = required<string>(body, "name");
  const clubName = required<string>(body, "club_name");

  const team = await one(
    `insert into public.teams (name, club_name, category, country, coach_id)
     values ($1, $2, $3, $4, $5)
     returning *`,
    [
      name,
      clubName,
      optionalString(body.category, "Senior"),
      optionalString(body.country, "DZ"),
      user.id,
    ],
  );

  return NextResponse.json(team, { status: 201 });
});

export const GET = withErrors(async (req: NextRequest) => {
  await getCurrentUser(req);
  const teams = await query("select * from public.teams order by created_at asc");
  return NextResponse.json(teams);
});
