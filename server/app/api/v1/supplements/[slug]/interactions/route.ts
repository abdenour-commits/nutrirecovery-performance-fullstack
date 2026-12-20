import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one, query } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest, ctx) => {
  await getCurrentUser(req);
  const { slug } = await ctx.params;

  const supplement = await one<{ id: string }>("select id from public.supplements where slug = $1", [slug]);
  if (!supplement) {
    throw new HttpError(404, "Supplement not found");
  }

  const rows = await query("select * from public.supplement_interactions where supplement_id = $1", [
    supplement.id,
  ]);
  return NextResponse.json(rows);
});
