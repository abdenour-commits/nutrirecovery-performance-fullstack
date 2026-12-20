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
    `select * from public.player_recovery_prescriptions
      where player_id = $1 order by prescription_date desc`,
    [id],
  );
  return NextResponse.json(rows);
});
