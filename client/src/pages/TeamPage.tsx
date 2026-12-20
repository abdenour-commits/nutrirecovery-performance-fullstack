import { dashboardApi, teamsApi } from '../services/api';
import { select, useSelection } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { Disclosure, Panel, QueryView, smallButton, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import type { SeasonCreate, TeamCreate, TeamMembershipCreate } from '../types/api';

const pickTeam = 'اختر فريقاً من القائمة.';

export default function TeamPage() {
  const { teamId } = useSelection();
  const teams = useQuery('teams', (s) => teamsApi.list(s));
  const players = useQuery(teamId ? `players-${teamId}` : null, (s) => teamsApi.players(teamId, s));
  const coach = useQuery(teamId ? `coach-${teamId}` : null, (s) => dashboardApi.coach(teamId, s));
  const teamOptions = teams.data?.map((t) => ({ value: t.id, label: t.name })) ?? [];

  return (
    <>
      <Panel title="الفرق">
        <QueryView query={teams} empty="لا توجد فرق بعد.">
          {(list) => (
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map((t) => (
                <li key={t.id}>
                  <button type="button" aria-pressed={t.id === teamId} onClick={() => select({ teamId: t.id, playerId: '' })} className={`w-full cursor-pointer rounded-2xl border p-4 text-start ${t.id === teamId ? 'border-gold bg-gold/10' : 'border-line'}`}>
                    <span className="block font-bold">{t.name}</span>
                    <span className="text-xs text-muted">{t.club_name} · {t.category} · {t.country}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
        <div className="mt-5 space-y-4">
          <Disclosure summary="+ فريق جديد">
            <SchemaForm<TeamCreate, unknown> schema="TeamCreate" submitLabel="إنشاء الفريق" onSubmit={(body) => teamsApi.create(body)} onSuccess={teams.reload} />
          </Disclosure>
          <Disclosure summary="+ موسم جديد">
            <SchemaForm<SeasonCreate, unknown> schema="SeasonCreate" options={{ team_id: teamOptions }} submitLabel="إنشاء الموسم" onSubmit={(body) => teamsApi.createSeason(body)} />
          </Disclosure>
          <Disclosure summary="+ ضم لاعب">
            <SchemaForm<TeamMembershipCreate, unknown> schema="TeamMembershipCreate" options={{ team_id: teamOptions }} submitLabel="ضم اللاعب" onSubmit={(body) => teamsApi.addMembership(body)} onSuccess={() => { players.reload(); coach.reload(); }} />
          </Disclosure>
        </div>
      </Panel>

      <Panel title="لوحة المدرب" action={teamId && <button type="button" className={smallButton} onClick={coach.reload}>تحديث</button>}>
        <QueryView query={coach} idle={pickTeam}>
          {(d) => (
            <div className="space-y-4">
              <DataView data={d} hide={['team_id', 'player_cards']} />
              <ul className="grid gap-3 md:grid-cols-2">
                {d.player_cards.map((p) => (
                  <li key={p.player_id} className="space-y-3 rounded-2xl border border-line p-4">
                    <DataView data={p} hide={['player_id']} />
                    <button type="button" className={smallButton} onClick={() => select({ playerId: p.player_id })}>اختيار اللاعب</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </QueryView>
      </Panel>

      <Panel title="لاعبو الفريق">
        <QueryView query={players} idle={pickTeam} empty="لا يوجد لاعبون في هذا الفريق.">
          {(list) => (
            <ul className="divide-y divide-line">
              {list.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <span><b>{p.full_name}</b> <bdi className="text-muted">{p.email}</bdi></span>
                  <button type="button" className={smallButton} onClick={() => select({ playerId: p.id })}>اختيار</button>
                </li>
              ))}
            </ul>
          )}
        </QueryView>
      </Panel>
    </>
  );
}
