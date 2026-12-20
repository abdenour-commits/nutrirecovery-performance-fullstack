import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import {
  asArray,
  asNumber,
  asBoolean,
  optionalNumber,
  optionalString,
  readBody,
  required,
  toJson,
  withErrors,
} from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  await getCurrentUser(req);
  const category = req.nextUrl.searchParams.get("category");

  const protocols = category
    ? await query("select * from public.recovery_protocols where category = $1 order by created_at asc", [category])
    : await query("select * from public.recovery_protocols order by created_at asc");

  return NextResponse.json(protocols);
});

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);

  const body = await readBody(req);
  const protocol = await one(
    `insert into public.recovery_protocols
       (title, title_ar, title_fr, category, description, duration_minutes, modalities, steps,
        hydration_advice, nutrition_advice, sleep_advice, contraindications, is_template, team_id, created_by)
     values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9,$10,$11,$12::jsonb,$13,$14,$15)
     returning *`,
    [
      required(body, "title"),
      optionalString(body.title_ar),
      optionalString(body.title_fr),
      required(body, "category"),
      required(body, "description"),
      Math.trunc(asNumber(body.duration_minutes, 30)),
      toJson(asArray(body.modalities)),
      toJson(asArray(body.steps)),
      optionalString(body.hydration_advice),
      optionalString(body.nutrition_advice),
      optionalString(body.sleep_advice),
      toJson(asArray(body.contraindications)),
      asBoolean(body.is_template, false),
      optionalString(body.team_id),
      user.id,
    ],
  );

  return NextResponse.json(protocol, { status: 201 });
});
