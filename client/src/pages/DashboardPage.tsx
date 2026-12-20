import { dashboardApi } from '../services/api';
import { useSelection } from '../lib/store';
import { enumLabels } from '../data/labels';
import { Notice, Panel, QueryView, smallButton, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import ReadinessGauge from '../components/landing/ReadinessGauge';

export default function DashboardPage() {
  const { playerId } = useSelection();
  const query = useQuery(playerId ? `dash-${playerId}` : null, (s) => dashboardApi.player(playerId, s));

  return (
    <QueryView query={query}>
      {(d) => (
        <div className="space-y-6">
          <Panel title={d.full_name} note={d.today} action={<button type="button" className={smallButton} onClick={query.reload}>تحديث</button>}>
            <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
              <ReadinessGauge value={d.latest_checkin?.readiness_score ?? null} label="جاهزية عضلية" />
              <dl className="grid grid-cols-2 gap-3 text-center">
                {[
                  ['حالة الجاهزية', d.latest_checkin ? enumLabels[d.latest_checkin.readiness_status] : '—'],
                  ['جودة النوم', d.latest_checkin ? `${d.latest_checkin.sleep_quality} / 10` : '—'],
                  ['ترطيب اليوم (مل)', d.today_hydration_ml],
                  ['هدف الترطيب (مل)', d.hydration_target_ml],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl border border-line p-4">
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="mt-1 text-lg font-bold"><bdi>{v}</bdi></dd>
                  </div>
                ))}
              </dl>
            </div>
          </Panel>
          <div className="grid gap-6 xl:grid-cols-2">
            <Panel title="خطة تغذية اليوم">
              {d.today_nutrition_plan ? <DataView data={d.today_nutrition_plan} hide={['id', 'player_id', 'created_by']} /> : <Notice>لا توجد خطة لليوم.</Notice>}
            </Panel>
            <Panel title="وصفة استشفاء اليوم">
              {d.today_recovery_prescription ? <DataView data={d.today_recovery_prescription} hide={['id', 'player_id', 'protocol_id', 'prescribed_by']} /> : <Notice>لا توجد وصفة لليوم.</Notice>}
            </Panel>
            <Panel title="المكملات النشطة">
              {d.active_supplements.length ? d.active_supplements.map((s) => <DataView key={s.id} data={s} hide={['id', 'player_id', 'supplement_id', 'assessment_id', 'prescribed_by']} />) : <Notice>لا توجد مكملات نشطة.</Notice>}
            </Panel>
            <Panel title="تنبيهات التعب المفتوحة">
              {d.open_fatigue_alerts.length ? d.open_fatigue_alerts.map((a) => <DataView key={a.id} data={a} hide={['id', 'player_id', 'checkin_id']} />) : <Notice>لا توجد تنبيهات.</Notice>}
            </Panel>
          </div>
        </div>
      )}
    </QueryView>
  );
}
