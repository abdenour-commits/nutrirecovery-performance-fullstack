import { NextResponse } from "next/server";

import { withErrors } from "@/lib/http";
import { verifySchemaMapping } from "@/lib/services/automap";

export const dynamic = "force-dynamic";

export const GET = withErrors(async () => {
  const report = await verifySchemaMapping();
  return NextResponse.json(report);
});
