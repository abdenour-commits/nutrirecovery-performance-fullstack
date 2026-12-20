import { NextResponse } from "next/server";

import { withErrors } from "@/lib/http";
import { generateTypescriptTypes } from "@/lib/services/automap";

export const dynamic = "force-dynamic";

export const GET = withErrors(async () => {
  return NextResponse.json({ filename: "types/supabase.ts", content: generateTypescriptTypes() });
});
