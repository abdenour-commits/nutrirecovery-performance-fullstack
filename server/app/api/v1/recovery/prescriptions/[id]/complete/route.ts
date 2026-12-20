import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest, ctx) => {
  const user = await getCurrentUser(req);
  const { id } = await ctx.params;

  const prescription = await one<{ id: string; player_id: string }>(
    "select id, player_id from public.player_recovery_prescriptions where id = $1",
    [id],
  );
  if (!prescription) {
    throw new HttpError(404, "Prescription not found");
  }
  ensurePlayerOrStaffAccess(user, prescription.player_id);

  const updated = await one(
    `update public.player_recovery_prescriptions
        set is_completed = true, completed_at = now(), updated_at = now()
      where id = $1 returning *`,
    [id],
  );
  return NextResponse.json(updated);
});
