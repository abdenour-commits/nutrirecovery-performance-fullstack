import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { query } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  await getCurrentUser(req);
  const mvpOnly = ["true", "1", "yes"].includes((req.nextUrl.searchParams.get("mvp_only") ?? "").toLowerCase());

  const rows = mvpOnly
    ? await query("select * from public.supplements where is_mvp_core = true order by created_at asc")
    : await query("select * from public.supplements order by created_at asc");

  return NextResponse.json(rows);
});
