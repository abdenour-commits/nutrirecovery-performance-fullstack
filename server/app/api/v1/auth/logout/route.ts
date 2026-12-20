import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { withErrors } from "@/lib/http";

export const dynamic = "force-dynamic";

// JWTs are stateless, so logout is performed client-side by discarding the
// tokens. This endpoint exists for a predictable API surface.
export const POST = withErrors(async (_req: NextRequest) => {
  return new NextResponse(null, { status: 204 });
});
