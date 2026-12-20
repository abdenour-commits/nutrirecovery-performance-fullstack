import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { query } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { id } = await ctx.params;
  ensurePlayerOrStaffAccess(user, id);

  const rows = await query(
    "select * from public.player_supplement_plans where player_id = $1 and is_active = true",
    [id],
  );
  return NextResponse.json(rows);
});
