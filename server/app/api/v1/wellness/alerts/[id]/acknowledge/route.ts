import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);
  const { id } = await ctx.params;

  const existing = await one("select id from public.fatigue_alerts where id = $1", [id]);
  if (!existing) {
    throw new HttpError(404, "Fatigue alert not found");
  }

  const alert = await one(
    "update public.fatigue_alerts set acknowledged_by = $2, acknowledged_at = now() where id = $1 returning *",
    [id, user.id],
  );
  return NextResponse.json(alert);
});
