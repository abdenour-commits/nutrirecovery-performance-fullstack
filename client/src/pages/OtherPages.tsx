import { dashboardApi, systemApi, teamsApi } from '../services/api';
import SchemaForm from '../components/forms/SchemaForm';
import { Disclosure, Panel, QueryView, smallButton, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import { useSession } from '../lib/store';
import { useState } from 'react';
import type { PilotEvaluationCreate } from '../types/api';

export function SpecialistPage() {
  const query = useQuery('specialist', (s) => dashboardApi.specialist(s));
  return (
    <Panel title="لوحة أخصائي التغذية" action={<button type="button" className={smallButton} onClick={query.reload}>تحديث</button>}>
      <QueryView query={query}>{(data) => <DataView data={data} />}</QueryView>
    </Panel>
  );
}

export function StudyPage() {
  const teams = useQuery('study-teams', (s) => teamsApi.list(s));
  return (
    <Panel title="تقييم الدراسة التجريبية" note="تقييم المدرب لأثر المنصة. لا توفر الواجهة البرمجية قائمة بالتقييمات السابقة.">
      <SchemaForm<PilotEvaluationCreate, unknown> schema="PilotEvaluationCreate" options={{ team_id: teams.data?.map((t) => ({ value: t.id, label: t.name })) ?? [] }} submitLabel="إرسال التقييم" onSubmit={(body) => dashboardApi.createPilotEvaluation(body)} />
    </Panel>
  );
}

function Check({ title, load }: { title: string; load: (s: AbortSignal) => Promise<object> }) {
  const [run, setRun] = useState(false);
  const query = useQuery(run ? title : null, load);
  return (
    <Panel title={title} action={<button type="button" className={smallButton} onClick={() => (run ? query.reload() : setRun(true))}>تشغيل</button>}>
      <QueryView query={query} idle="اضغط تشغيل لإرسال الطلب.">{(data) => <DataView data={data} />}</QueryView>
    </Panel>
  );
}

export function SystemPage() {
  const signedIn = Boolean(useSession());
  return (
    <>
      <Check title="صحة الخادم" load={(s) => systemApi.health(s)} />
      <Check title="التحقق من قاعدة البيانات" load={(s) => systemApi.verifyDatabase(s)} />
      <Check title="أنواع TypeScript" load={(s) => systemApi.typescriptTypes(s)} />
      {signedIn ? <Check title="بنية قاعدة البيانات" load={(s) => systemApi.reflectDatabase(s)} /> : <Disclosure summary="بنية قاعدة البيانات">يتطلب تسجيل الدخول.</Disclosure>}
    </>
  );
}
