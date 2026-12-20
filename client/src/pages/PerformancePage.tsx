import { useState } from 'react';
import { performanceApi } from '../services/api';
import { useSelection } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { Disclosure, Notice, Panel, QueryView, smallButton, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import type { MatchCreate, PerformanceTestCreate, TrainingSessionCreate, VideoAnalysisCreate } from '../types/api';

export default function PerformancePage() {
  const { playerId, teamId } = useSelection();
  const [seasonInput, setSeasonInput] = useState('');
  const [seasonId, setSeasonId] = useState('');
  const file = useQuery(playerId ? `season-${playerId}-${seasonId}` : null, (s) => performanceApi.seasonFile(playerId, { season_id: seasonId || undefined }, s));
  const player = { player_id: playerId };

  return (
    <>
      <Panel
        title="الملف الرقمي للموسم"
        action={
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setSeasonId(seasonInput.trim()); file.reload(); }}>
            <input aria-label="معرّف الموسم" dir="ltr" placeholder="Season UUID" value={seasonInput} onChange={(e) => setSeasonInput(e.target.value)} className="w-40 rounded-xl border border-line bg-deep px-3 py-2 text-xs" />
            <button type="submit" className={smallButton}>عرض</button>
          </form>
        }
      >
        <QueryView query={file}>{(data) => <DataView data={data} hide={['player_id']} />}</QueryView>
      </Panel>

      <Panel title="تسجيلات جديدة">
        {playerId ? (
          <div className="space-y-4">
            <Disclosure summary="حصة تدريبية (sRPE)">
              <SchemaForm<TrainingSessionCreate, unknown> schema="TrainingSessionCreate" fixed={teamId ? { ...player, team_id: teamId } : player} submitLabel="تسجيل الحصة" onSubmit={(body) => performanceApi.logSession(body)} onSuccess={file.reload} />
            </Disclosure>
            <Disclosure summary="اختبار أداء">
              <SchemaForm<PerformanceTestCreate, unknown> schema="PerformanceTestCreate" fixed={player} submitLabel="تسجيل الاختبار" onSubmit={(body) => performanceApi.recordTest(body)} onSuccess={file.reload} />
            </Disclosure>
            <Disclosure summary="تحليل فيديو">
              <SchemaForm<VideoAnalysisCreate, unknown> schema="VideoAnalysisCreate" fixed={player} submitLabel="تسجيل التحليل" onSubmit={(body) => performanceApi.addVideo(body)} onSuccess={file.reload} />
            </Disclosure>
          </div>
        ) : (<Notice>اختر لاعباً أولاً.</Notice>)}
      </Panel>

      <Panel title="المباريات">
        {teamId ? (
          <SchemaForm<MatchCreate, unknown> schema="MatchCreate" fixed={{ team_id: teamId }} submitLabel="تسجيل المباراة" onSubmit={(body) => performanceApi.createMatch(body)} />
        ) : (<Notice>اختر فريقاً من الأعلى لتسجيل مباراة (للمدرب).</Notice>)}
      </Panel>
    </>
  );
}
