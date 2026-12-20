import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asBoolean, asNumber, HttpError, optionalString, readBody, required, withErrors } from "@/lib/http";
import { getCurrentUser } from "@/lib/security";
import { computeSmartDosageSchedule, type SupplementRow } from "@/lib/services/supplement";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  await getCurrentUser(req);
  const body = await readBody(req);

  const slug = required<string>(body, "supplement_slug");
  const supplement = await one<SupplementRow>("select * from public.supplements where slug = $1", [slug]);
  if (!supplement) {
    throw new HttpError(404, "Supplement slug not found");
  }

  const result = computeSmartDosageSchedule({
    supplement,
    weight_kg: asNumber(body.weight_kg, 0),
    training_time: optionalString(body.training_time, "17:00"),
    match_time: optionalString(body.match_time),
    sleep_time: optionalString(body.sleep_time, "23:00") ?? "23:00",
    include_loading_phase: asBoolean(body.include_loading_phase, false),
  });

  return NextResponse.json(result);
});
