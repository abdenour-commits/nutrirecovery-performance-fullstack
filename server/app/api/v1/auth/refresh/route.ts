import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { readBody, required, withErrors } from "@/lib/http";
import { ensureClientRoleAllowed, issueTokens, verifyRefreshToken } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const body = await readBody(req);
  const refreshToken = required<string>(body, "refresh_token");

  const user = await verifyRefreshToken(refreshToken);
  ensureClientRoleAllowed(req, user.role);
  const tokens = await issueTokens({
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    full_name: user.full_name,
  });

  const { id, email, username, role, full_name } = user;
  return NextResponse.json({ ...tokens, user: { id, email, username, role, full_name } });
});
