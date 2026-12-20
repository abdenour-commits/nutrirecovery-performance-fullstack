import { useState } from 'react';
import { recoveryApi } from '../services/api';
import { useSelection } from '../lib/store';
import { enumLabels } from '../data/labels';
import SchemaForm from '../components/forms/SchemaForm';
import { ActionButton, Disclosure, Notice, Panel, QueryView, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import Badge from '../components/ui/Badge';
import type { DailyRecoveryPrescriptionRequest, ProtocolCategory, RecoveryProtocolCreate, RecoveryProtocolUpdate } from '../types/api';

const categories: ProtocolCategory[] = ['high_intensity_session', 'post_match', 'strength_training', 'endurance_training', 'high_fatigue'];

export default function RecoveryPage() {
  const { playerId, teamId } = useSelection();
  const [category, setCategory] = useState<ProtocolCategory | ''>('');
  const protocols = useQuery(`protocols-${category}`, (s) => recoveryApi.listProtocols({ category: category || undefined }, s));
  const prescriptions = useQuery(playerId ? `rx-${playerId}` : null, (s) => recoveryApi.listPrescriptions(playerId, s));

  return (
    <>
      <Panel
        title="مكتبة البروتوكولات"
        action={
          <select aria-label="الفئة" value={category} onChange={(e) => setCategory(e.target.value as ProtocolCategory | '')} className="rounded-xl border border-line bg-deep px-3 py-2 text-sm">
            <option value="">كل الفئات</option>
            {categories.map((c) => (<option key={c} value={c}>{enumLabels[c]}</option>))}
          </select>
        }
      >
        <QueryView query={protocols} empty="لا توجد بروتوكولات في هذه الفئة.">
          {(list) => (
            <ul className="grid gap-4 md:grid-cols-2">
              {list.map((p) => (
                <li key={p.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <Badge>{enumLabels[p.category]} · <span className="latin">{p.duration_minutes} min</span></Badge>
                  <h3 className="font-bold">{p.title_ar || p.title}</h3>
                  <p className="text-sm leading-relaxed text-muted" dir="auto">{p.description}</p>
                  <Disclosure summary="التفاصيل"><DataView data={p} hide={['id', 'title_ar', 'description', 'category', 'duration_minutes', 'team_id', 'created_by']} /></Disclosure>
                  <Disclosure summary="تعديل (مدرب / أخصائي)">
                    <SchemaForm<RecoveryProtocolUpdate, unknown> schema="RecoveryProtocolUpdate" initial={p} send="changes" submitLabel="حفظ" showResult={false} onSubmit={(body) => recoveryApi.updateProtocol(p.id, body)} onSuccess={protocols.reload} />
                  </Disclosure>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
        <div className="mt-5">
          <Disclosure summary="+ بروتوكول جديد (مدرب / أخصائي)">
            <SchemaForm<RecoveryProtocolCreate, unknown> schema="RecoveryProtocolCreate" fixed={teamId ? { team_id: teamId } : {}} submitLabel="إنشاء البروتوكول" onSubmit={(body) => recoveryApi.createProtocol(body)} onSuccess={protocols.reload} />
          </Disclosure>
        </div>
      </Panel>

      <Panel title="وصفة الاستشفاء اليومية">
        {playerId ? (
          <SchemaForm<DailyRecoveryPrescriptionRequest, unknown> schema="DailyRecoveryPrescriptionRequest" fixed={{ player_id: playerId }} submitLabel="توليد الوصفة" showResult={false} onSubmit={(body) => recoveryApi.generateDaily(body)} onSuccess={prescriptions.reload} />
        ) : (<Notice>اختر لاعباً أولاً.</Notice>)}
      </Panel>

      <Panel title="سجل الوصفات">
        <QueryView query={prescriptions}>
          {(list) => (
            <ul className="space-y-4">
              {list.map((r) => (
                <li key={r.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <DataView data={r} hide={['id', 'player_id', 'protocol_id', 'prescribed_by']} />
                  {!r.is_completed && <ActionButton run={() => recoveryApi.completePrescription(r.id)} onDone={prescriptions.reload}>تم الإنجاز</ActionButton>}
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Panel>
    </>
  );
}
