import { Activity, Apple, BarChart3, ClipboardList, Dumbbell, Home, LogOut, Moon, Pill, Server, Stethoscope, User, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { authApi, teamsApi } from '../../services/api';
import { setSession } from '../../services/session';
import { select, useSelection, useSession } from '../../lib/store';
import { enumLabels } from '../../data/labels';
import type { UserRole } from '../../types/api';
import { smallButton, useQuery } from './ui';

const STAFF_ROLES: UserRole[] = ['coach', 'specialist', 'nutritionist', 'admin'];

type AppLink = { path: string; label: string; icon: LucideIcon; roles?: UserRole[] };

export const appLinks: AppLink[] = [
  { path: '/dashboard', label: 'لوحة اللاعب', icon: BarChart3, roles: STAFF_ROLES },
  { path: '/recovery', label: 'بروتوكولات الاستشفاء', icon: Activity, roles: STAFF_ROLES },
  { path: '/nutrition', label: 'التغذية المخصصة', icon: Apple, roles: STAFF_ROLES },
  { path: '/wellness', label: 'النوم والتعب', icon: Moon, roles: STAFF_ROLES },
  { path: '/performance', label: 'مختبر الأداء', icon: Dumbbell, roles: STAFF_ROLES },
  { path: '/supplements', label: 'المكملات', icon: Pill, roles: STAFF_ROLES },
  { path: '/team', label: 'الفريق والمدرب', icon: Users, roles: ['coach', 'admin'] as UserRole[] },
  { path: '/specialist', label: 'أخصائي التغذية', icon: Stethoscope, roles: ['specialist', 'nutritionist', 'admin'] as UserRole[] },
  { path: '/study', label: 'الدراسة التجريبية', icon: ClipboardList, roles: STAFF_ROLES },
  { path: '/profile', label: 'الملف الشخصي', icon: User, roles: STAFF_ROLES },
  { path: '/system', label: 'حالة النظام', icon: Server },
];

const selectClass = 'min-w-0 rounded-xl border border-line bg-deep px-3 py-2 text-sm focus:border-gold focus:outline-none';

/** Chooses the team and player that the pages act on. */
function ContextBar() {
  const session = useSession();
  const { playerId, teamId } = useSelection();
  const profile = session?.profile;
  const isPlayer = profile?.role === 'player';
  const teams = useQuery(session && !isPlayer ? 'ctx-teams' : null, (s) => teamsApi.list(s));
  const players = useQuery(teamId && !isPlayer ? `ctx-players-${teamId}` : null, (s) => teamsApi.players(teamId, s));
  const [manual, setManual] = useState('');

  useEffect(() => {
    if (isPlayer && profile) select({ playerId: profile.id });
  }, [isPlayer, profile]);

  if (!session || isPlayer) return null;
  return (
    <div className="glass mb-6 flex flex-wrap items-center gap-3 rounded-2xl p-3 text-sm">
      <select aria-label="الفريق" className={selectClass} value={teamId} onChange={(e) => select({ teamId: e.target.value, playerId: '' })}>
        <option value="">— الفريق —</option>
        {teams.data?.map((t) => (<option key={t.id} value={t.id}>{t.name}</option>))}
      </select>
      <select aria-label="اللاعب" className={selectClass} value={playerId} onChange={(e) => select({ playerId: e.target.value })}>
        <option value="">— اللاعب —</option>
        {players.data?.map((p) => (<option key={p.id} value={p.id}>{p.full_name}</option>))}
        {playerId && !players.data?.some((p) => p.id === playerId) && <option value={playerId}>{playerId}</option>}
      </select>
      <form
        className="flex min-w-0 basis-full gap-2 sm:basis-56 sm:grow"
        onSubmit={(e) => { e.preventDefault(); if (manual.trim()) select({ playerId: manual.trim() }); }}
      >
        <input aria-label="معرّف اللاعب" dir="ltr" className={`${selectClass} w-full`} placeholder="Player UUID" value={manual} onChange={(e) => setManual(e.target.value)} />
        <button type="submit" className={smallButton}>اختيار</button>
      </form>
      {(teams.error ?? players.error) && <p role="alert" className="w-full text-xs text-red-200">{teams.error ?? players.error}</p>}
    </div>
  );
}

export default function AppShell({ route, title, children }: { route: string; title: string; children: ReactNode }) {
  const profile = useSession()?.profile;
  const visibleLinks = appLinks.filter(
    (link) => !profile || !link.roles || link.roles.includes(profile.role),
  );
  const linkClass = (active: boolean) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm whitespace-nowrap transition ${active ? 'bg-gold font-bold text-deep' : 'text-muted hover:bg-white/5 hover:text-white'}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:px-8">
      <aside className="mb-5 min-w-0 lg:mb-0">
        <nav aria-label="أقسام المنصة" className="glass flex gap-1 overflow-x-auto rounded-2xl p-2 lg:sticky lg:top-4 lg:flex-col">
          <a href="#/" className={linkClass(false)}><Home className="size-4" />الرئيسية</a>
          {visibleLinks.map(({ path, label, icon: Icon }) => (
            <a key={path} href={`#${path}`} aria-current={route === path ? 'page' : undefined} className={linkClass(route === path)}>
              <Icon className="size-4 shrink-0" />{label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="min-w-0">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
          {profile && (
            <div className="flex items-center gap-3 text-sm">
              <span className="text-muted">{profile.full_name} · {enumLabels[profile.role] ?? profile.role}</span>
              <button type="button" className={smallButton} onClick={async () => { await authApi.logout().catch(() => undefined); setSession(null); select({ playerId: '', teamId: '' }); }}>
                <LogOut className="size-3.5" />خروج
              </button>
            </div>
          )}
        </header>
        <ContextBar />
        <div className="space-y-6">{children}</div>
      </main>
    </div>
  );
}
