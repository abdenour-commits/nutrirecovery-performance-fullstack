import { useEffect, useState, useSyncExternalStore } from 'react';
import { readinessPreview, type ReadinessView } from '../data/landing';
import { dashboardApi } from '../services/api';
import { getSession, subscribeSession } from '../services/session';
import type { PlayerDashboardResponse } from '../types/api';

function toView({ latest_checkin, today_hydration_ml }: PlayerDashboardResponse): ReadinessView {
  return {
    score: latest_checkin?.readiness_score ?? null, // assumed 0–100; the document gives no range
    badge: latest_checkin?.readiness_status.replace('_', ' ').toUpperCase() ?? 'NO CHECK-IN',
    restingHeartRate: null, // the API has no heart-rate field
    sleepQuality: latest_checkin?.sleep_quality ?? null,
    hydrationLiters: today_hydration_ml / 1000,
  };
}

const empty: ReadinessView = { score: null, badge: '—', restingHeartRate: null, sleepQuality: null, hydrationLiters: null };

/**
 * No session: the static design preview, with no network request.
 * Signed-in player: GET /api/v1/dashboard/player/{player_id}. Preview numbers are never mixed in.
 */
export function useReadiness(): ReadinessView {
  const session = useSyncExternalStore(subscribeSession, getSession);
  const [live, setLive] = useState<{ owner: object; view: ReadinessView } | null>(null);

  useEffect(() => {
    if (!session || session.profile?.role !== 'player') return;
    const controller = new AbortController();
    dashboardApi
      .player(session.profile.id, controller.signal)
      .then((dashboard) => setLive({ owner: session, view: toView(dashboard) }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) console.warn('Could not load the player dashboard', error);
      });
    return () => controller.abort();
  }, [session]);

  if (session?.profile?.role !== 'player') return readinessPreview;
  return live?.owner === session ? live.view : empty;
}
