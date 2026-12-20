import { useState } from 'react';
import { supplementsApi } from '../services/api';
import { useSelection } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { Disclosure, Notice, Panel, QueryView, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import Badge from '../components/ui/Badge';
import type { PlayerSupplementPlanCreate, SmartDosageTimeRequest, SupplementAssessmentCreate } from '../types/api';

function Interactions({ slug }: { slug: string }) {
  const query = useQuery(`interactions-${slug}`, (s) => supplementsApi.interactions(slug, s));
  return (
    <QueryView query={query} empty="لا توجد تفاعلات مسجلة.">
      {(list) => (<div className="space-y-3">{list.map((i) => <DataView key={i.id} data={i} hide={['id', 'supplement_id']} />)}</div>)}
    </QueryView>
  );
}

export default function SupplementsPage() {
  const { playerId } = useSelection();
  const [mvpOnly, setMvpOnly] = useState(false);
  const catalog = useQuery(`supplements-${mvpOnly}`, (s) => supplementsApi.list({ mvp_only: mvpOnly }, s));
  const plans = useQuery(playerId ? `splans-${playerId}` : null, (s) => supplementsApi.listPlans(playerId, s));
  const bySlug = catalog.data?.map((s) => ({ value: s.slug, label: s.name_ar || s.name })) ?? [];
  const byId = catalog.data?.map((s) => ({ value: s.id, label: s.name_ar || s.name })) ?? [];

  return (
    <>
      <Panel
        title="قاعدة المكملات"
        action={
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-gold" checked={mvpOnly} onChange={(e) => setMvpOnly(e.target.checked)} />
            الأساسية فقط
          </label>
        }
      >
        <QueryView query={catalog}>
          {(list) => (
            <ul className="grid gap-4 md:grid-cols-2">
              {list.map((s) => (
                <li key={s.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <Badge>درجة الدليل <span className="latin">{s.evidence_grade}</span></Badge>
                  <h3 className="font-bold">{s.name_ar || s.name}</h3>
                  <p className="text-sm text-muted" dir="auto">{s.standard_dose_description}</p>
                  <Disclosure summary="التفاصيل"><DataView data={s} hide={['id', 'name_ar', 'slug']} /></Disclosure>
                  <Disclosure summary="التفاعلات"><Interactions slug={s.slug} /></Disclosure>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Panel>

      <Panel title="الجرعة والتوقيت الذكي">
        <SchemaForm<SmartDosageTimeRequest, unknown> schema="SmartDosageTimeRequest" options={{ supplement_slug: bySlug }} submitLabel="احسب" onSubmit={(body) => supplementsApi.smartDosageTime(body)} />
      </Panel>

      {playerId ? (
        <>
          <Panel title="تقييم المكملات">
            <SchemaForm<SupplementAssessmentCreate, unknown> schema="SupplementAssessmentCreate" fixed={{ player_id: playerId }} submitLabel="إرسال التقييم" onSubmit={(body) => supplementsApi.createAssessment(body)} />
          </Panel>
          <Panel title="خطط اللاعب">
            <div className="space-y-4">
              <QueryView query={plans}>
                {(list) => (<ul className="space-y-4">{list.map((p) => (<li key={p.id} className="rounded-2xl border border-line p-4"><DataView data={p} hide={['id', 'player_id', 'prescribed_by']} /></li>))}</ul>)}
              </QueryView>
              <Disclosure summary="+ خطة مكملات">
                <SchemaForm<PlayerSupplementPlanCreate, unknown> schema="PlayerSupplementPlanCreate" fixed={{ player_id: playerId }} options={{ supplement_id: byId }} submitLabel="إنشاء الخطة" showResult={false} onSubmit={(body) => supplementsApi.createPlan(body)} onSuccess={plans.reload} />
              </Disclosure>
            </div>
          </Panel>
        </>
      ) : (<Notice>اختر لاعباً لإجراء التقييم وعرض خططه.</Notice>)}
    </>
  );
}
