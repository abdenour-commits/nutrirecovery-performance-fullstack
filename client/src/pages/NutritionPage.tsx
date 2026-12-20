import { nutritionApi } from '../services/api';
import { ApiError } from '../services/http';
import { useSelection } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { Disclosure, Notice, Panel, QueryView, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import type { GenerateNutritionPlanRequest, HydrationLogCreate, NutritionPlanCoachUpdate, NutritionProfileUpsert } from '../types/api';

export default function NutritionPage() {
  const { playerId } = useSelection();
  // 404 means "no profile yet", which is where the create form is needed.
  const profile = useQuery(playerId ? `nprofile-${playerId}` : null, (s) =>
    nutritionApi.getProfile(playerId, s).catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }),
  );
  const plans = useQuery(playerId ? `plans-${playerId}` : null, (s) => nutritionApi.listPlans(playerId, s));

  if (!playerId) return <Notice>اختر لاعباً من الأعلى لعرض التغذية.</Notice>;
  return (
    <>
      <Panel title="الملف الغذائي">
        <QueryView query={profile}>
          {(p) => (
            <div className="space-y-4">
              {p ? <DataView data={p} hide={['id', 'player_id', 'managed_by_coach_id']} /> : <Notice>لا يوجد ملف غذائي لهذا اللاعب بعد.</Notice>}
              <Disclosure summary={p ? 'تعديل الملف' : 'إنشاء الملف'}>
                <SchemaForm<NutritionProfileUpsert, unknown> key={playerId} schema="NutritionProfileUpsert" initial={p ?? undefined} submitLabel="حفظ الملف" showResult={false} onSubmit={(body) => nutritionApi.upsertProfile(playerId, body)} onSuccess={profile.reload} />
              </Disclosure>
            </div>
          )}
        </QueryView>
      </Panel>

      <Panel title="المساعد الغذائي حسب الحصة">
        <SchemaForm<GenerateNutritionPlanRequest, unknown> schema="GenerateNutritionPlanRequest" fixed={{ player_id: playerId }} submitLabel="توليد خطة" showResult={false} onSubmit={(body) => nutritionApi.generatePlan(body)} onSuccess={plans.reload} />
      </Panel>

      <Panel title="تسجيل السوائل">
        <SchemaForm<HydrationLogCreate, unknown> schema="HydrationLogCreate" fixed={{ player_id: playerId }} submitLabel="تسجيل" onSubmit={(body) => nutritionApi.logHydration(body)} />
      </Panel>

      <Panel title="خطط التغذية">
        <QueryView query={plans}>
          {(list) => (
            <ul className="space-y-4">
              {list.map((plan) => (
                <li key={plan.id} className="space-y-3 rounded-2xl border border-line p-4">
                  <DataView data={plan} hide={['id', 'player_id', 'created_by']} />
                  <Disclosure summary="مراجعة وتعديل (مدرب / أخصائي)">
                    <SchemaForm<NutritionPlanCoachUpdate, unknown> schema="NutritionPlanCoachUpdate" initial={plan} send="changes" submitLabel="حفظ" showResult={false} onSubmit={(body) => nutritionApi.coachUpdatePlan(plan.id, body)} onSuccess={plans.reload} />
                  </Disclosure>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Panel>
    </>
  );
}
