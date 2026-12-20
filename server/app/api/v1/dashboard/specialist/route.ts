import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { query } from "@/lib/db";
import { toIso, withErrors } from "@/lib/http";
import { getCurrentUser, requireRoles } from "@/lib/security";

export const dynamic = "force-dynamic";

export const GET = withErrors(async (req: NextRequest) => {
  const user = await getCurrentUser(req);
  requireRoles("specialist", "nutritionist", "admin")(user);

  const flagged = await query<{
    id: string;
    player_id: string;
    interactions_detected: unknown;
    medications: unknown;
    blood_tests: unknown;
    created_at: Date | string;
  }>(
    `select id, player_id, interactions_detected, medications, blood_tests, created_at
       from public.supplement_assessments
      where requires_specialist_review = true
      order by created_at desc limit 20`,
  );

  const alerts = await query(
    `select * from public.fatigue_alerts
      where acknowledged_at is null and severity in ('high', 'critical')
      order by created_at desc limit 20`,
  );

  return NextResponse.json({
    pending_reviews_count: flagged.length,
    flagged_assessments: flagged.map((assessment) => ({
      assessment_id: assessment.id,
      player_id: assessment.player_id,
      interactions_detected: assessment.interactions_detected,
      medications: assessment.medications,
      blood_tests: assessment.blood_tests,
      created_at: toIso(assessment.created_at),
    })),
    open_critical_alerts: alerts,
  });
});
