import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { createAccount, parsePublicSignupRole, toTokenUser } from "@/lib/accounts";
import { readBody, withErrors } from "@/lib/http";
import { isMobileClient, issueTokens } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const body = await readBody(req);

  // Mobile signups always create players. Website signups must explicitly pick
  // one of the public professional roles; admin accounts are never created here.
  const role = isMobileClient(req) ? "player" : parsePublicSignupRole(body.role);

  const profile = await createAccount({
    username: body.username,
    password: body.password,
    email: body.email,
    full_name: body.full_name,
    phone: body.phone,
    preferred_language: body.preferred_language,
    role,
  });

  const tokens = await issueTokens(toTokenUser(profile));
  return NextResponse.json({ ...tokens, user: profile }, { status: 201 });
});
