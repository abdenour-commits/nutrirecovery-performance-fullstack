import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asBoolean, asNumber, HttpError, optionalString, readBody, withErrors } from "@/lib/http";
import { ensurePlayerOrStaffAccess, getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);

  const targetPlayerId = optionalString(body.player_id) ?? user.id;
  ensurePlayerOrStaffAccess(user, targetPlayerId);

  const amountMl = Math.trunc(asNumber(body.amount_ml, 0));
  if (amountMl <= 0 || amountMl > 5000) {
    throw new HttpError(422, "amount_ml must be between 1 and 5000");
  }

  const log = await one(
    `insert into public.hydration_logs (player_id, amount_ml, beverage_type, electrolytes_included, notes)
     values ($1,$2,$3,$4,$5) returning *`,
    [
      targetPlayerId,
      amountMl,
      optionalString(body.beverage_type, "water"),
      asBoolean(body.electrolytes_included, false),
      optionalString(body.notes),
    ],
  );

  return NextResponse.json(log, { status: 201 });
});
