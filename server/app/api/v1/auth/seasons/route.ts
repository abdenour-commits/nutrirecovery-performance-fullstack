import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asBoolean, readBody, required, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "admin")(user);

  const body = await readBody(req);
  const season = await one(
    `insert into public.seasons (team_id, name, start_date, end_date, is_active)
     values ($1, $2, $3, $4, $5)
     returning *`,
    [
      required(body, "team_id"),
      required(body, "name"),
      required(body, "start_date"),
      required(body, "end_date"),
      asBoolean(body.is_active, true),
    ],
  );

  return NextResponse.json(season, { status: 201 });
});
