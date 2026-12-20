import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { asObject, optionalString, readBody, required, toJson, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("coach", "specialist", "nutritionist", "admin")(user);

  const body = await readBody(req);
  const video = await one(
    `insert into public.video_analyses
       (player_id, uploaded_by, season_id, title, video_url, analysis_type, findings, coach_feedback)
     values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8)
     returning *`,
    [
      required(body, "player_id"),
      user.id,
      optionalString(body.season_id),
      required(body, "title"),
      required(body, "video_url"),
      optionalString(body.analysis_type, "biomechanics"),
      toJson(asObject(body.findings)),
      optionalString(body.coach_feedback),
    ],
  );

  return NextResponse.json(video, { status: 201 });
});
