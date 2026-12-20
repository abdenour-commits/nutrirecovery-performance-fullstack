import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { one } from "@/lib/db";
import { HttpError, readBody, required, withErrors } from "@/lib/http";
import { hashPassword, validatePassword, verifyPassword } from "@/lib/password";
import { getCurrentUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export const POST = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  const body = await readBody(req);
  const currentPassword = required<string>(body, "current_password");
  const newPassword = validatePassword(body.new_password);

  const row = await one<{ password_hash: string | null }>(
    "select password_hash from public.profiles where id = $1",
    [user.id],
  );
  if (!row?.password_hash || !(await verifyPassword(currentPassword, row.password_hash))) {
    throw new HttpError(401, "Current password is incorrect");
  }

  const passwordHash = await hashPassword(newPassword);
  await one("update public.profiles set password_hash = $1, updated_at = now() where id = $2", [
    passwordHash,
    user.id,
  ]);

  return NextResponse.json({ detail: "Password updated" });
});
