import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, withErrors } from "@/lib/http";
import { normalizeUsername } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  const raw = req.nextUrl.searchParams.get("username");
  if (!raw) {
    throw new HttpError(422, "Field required: username");
  }
  const username = normalizeUsername(raw);
  const existing = await one<{ id: string }>("select id from public.profiles where lower(username) = $1 limit 1", [
    username,
  ]);
  return NextResponse.json({ username, available: !existing });
});
