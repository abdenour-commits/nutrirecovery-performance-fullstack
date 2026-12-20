import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { config } from "@/lib/config";
import { one } from "@/lib/db";
import { HttpError, readBody, required, withErrors } from "@/lib/http";
import { createSupabaseToken, ensureClientRoleAllowed } from "@/lib/security";

export const dynamic = "force-dynamic";

type DevProfile = {
  id: string;
  username: string | null;
  email: string | null;
  full_name: string;
  role: string;
  is_active: boolean;
};

export const POST = withErrors(async (req: NextRequest) => {
  if (config.APP_ENV === "production") {
    throw new HttpError(403, "Disabled in production");
  }

  const body = await readBody(req);
  const userId = required<string>(body, "user_id");

  const profile = await one<DevProfile>(
    `select id, username, email, full_name, role, is_active
     from public.profiles where id = $1`,
    [userId],
  );
  if (!profile) {
    throw new HttpError(404, "Profile not found");
  }
  if (!profile.is_active) {
    throw new HttpError(403, "Account is disabled");
  }
  ensureClientRoleAllowed(req, profile.role);

  const token = await createSupabaseToken(
    {
      sub: profile.id,
      email: profile.email,
      role: "authenticated",
      app_role: profile.role,
      user_metadata: { role: profile.role, full_name: profile.full_name },
    },
    3600,
  );

  return NextResponse.json({ access_token: token, token_type: "bearer", expires_in: 3600, profile });
});
