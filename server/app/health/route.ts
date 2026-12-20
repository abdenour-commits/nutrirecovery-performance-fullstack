import { NextResponse } from "next/server";

import { config } from "@/lib/config";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ status: "ok", service: config.APP_NAME, version: config.APP_VERSION });
}
