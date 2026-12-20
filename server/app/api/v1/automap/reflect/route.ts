import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";
import { reflectLiveDatabase } from "@/lib/services/automap";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("admin", "coach", "specialist", "nutritionist")(user);

  const reflected = await reflectLiveDatabase();
  return NextResponse.json({
    dialect: "postgresql",
    table_count: Object.keys(reflected).length,
    tables: reflected,
  });
});
