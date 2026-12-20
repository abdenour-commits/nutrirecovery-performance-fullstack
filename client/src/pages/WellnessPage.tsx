import { wellnessApi } from '../services/api';
import { useSelection } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { ActionButton, Notice, Panel, QueryView, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import type { CheckinWithAlertsResponse, DailyCheckinCreate } from '../types/api';

export default function WellnessPage() {
  const { playerId } = useSelection();
  const history = useQuery(playerId ? `checkins-${playerId}` : null, (s) => wellnessApi.listCheckins(playerId, s));
  const alerts = useQuery(playerId ? `alerts-${playerId}` : null, (s) => wellnessApi.listAlerts(playerId, s));

  if (!playerId) return <Notice>اختر لاعباً من الأعلى.</Notice>;
  return (
    <>
      <Panel title="تسجيل الصباح" note="يحسب الخادم درجة الجاهزية ويصدر التنبيه المبكر.">
        <SchemaForm<DailyCheckinCreate, CheckinWithAlertsResponse>
          schema="DailyCheckinCreate"
          fixed={{ player_id: playerId }}
          submitLabel="إرسال التسجيل"
          onSubmit={(body) => wellnessApi.submitCheckin(body)}
          onSuccess={() => { history.reload(); alerts.reload(); }}
        />
      </Panel>
      <Panel title="تنبيهات التعب المبكرة">
        <QueryView query={alerts} empty="لا توجد تنبيهات.">
          {(list) => (
            <ul className="space-y-4">
              {list.map((a) => (
                <li key={a.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <DataView data={a} hide={['id', 'player_id', 'checkin_id']} />
                  {!a.acknowledged_at && <ActionButton run={() => wellnessApi.acknowledgeAlert(a.id)} onDone={alerts.reload}>تأكيد الاطلاع (مدرب / أخصائي)</ActionButton>}
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Panel>
      <Panel title="سجل الجاهزية">
        <QueryView query={history}>
          {(list) => (
            <ul className="space-y-4">
              {list.map((c) => (<li key={c.id} className="rounded-2xl border border-line p-4"><DataView data={c} hide={['id', 'player_id']} /></li>))}
            </ul>
          )}
        </QueryView>
      </Panel>
    </>
  );
}
