import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { query } from "@/lib/db";
import { withErrors } from "@/lib/http";
import { getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest, ctx) => {
  await getCurrentUser(req);
  const { team_id } = await ctx.params;

  const memberships = await query<{ player_id: string }>(
    "select player_id from public.team_memberships where team_id = $1 and is_active = true",
    [team_id],
  );
  if (memberships.length === 0) {
    return NextResponse.json([]);
  }

  const playerIds = memberships.map((membership) => membership.player_id);
  const players = await query(
    `select id, username, email, full_name, role, phone, preferred_language,
            avatar_url, is_active, created_at, updated_at
     from public.profiles where id = any($1::uuid[])`,
    [playerIds],
  );
  return NextResponse.json(players);
});
