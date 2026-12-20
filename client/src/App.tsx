import type { ComponentType } from 'react';
import Navbar from './components/layout/Navbar';
import HeroSection from './components/landing/HeroSection';
import AppShell from './components/app/AppShell';
import { Notice } from './components/app/ui';
import { useRoute } from './lib/router';
import { useSession } from './lib/store';
import { LoginPage, ProfilePage, RegisterPage } from './pages/AuthPages';
import DashboardPage from './pages/DashboardPage';
import RecoveryPage from './pages/RecoveryPage';
import NutritionPage from './pages/NutritionPage';
import WellnessPage from './pages/WellnessPage';
import PerformancePage from './pages/PerformancePage';
import SupplementsPage from './pages/SupplementsPage';
import TeamPage from './pages/TeamPage';
import { SpecialistPage, StudyPage, SystemPage } from './pages/OtherPages';
import type { UserRole } from './types/api';

const STAFF_ROLES: UserRole[] = ['coach', 'specialist', 'nutritionist', 'admin'];
const COACH_ROLES: UserRole[] = ['coach', 'admin'];
const NUTRITION_ROLES: UserRole[] = ['specialist', 'nutritionist', 'admin'];

const pages: Record<string, { title: string; Page: ComponentType; open?: boolean; roles?: UserRole[] }> = {
  '/login': { title: 'تسجيل الدخول', Page: LoginPage, open: true },
  '/register': { title: 'إنشاء حساب', Page: RegisterPage, open: true },
  '/system': { title: 'حالة النظام', Page: SystemPage, open: true },
  '/dashboard': { title: 'لوحة اللاعب', Page: DashboardPage, roles: STAFF_ROLES },
  '/recovery': { title: 'بروتوكولات الاستشفاء', Page: RecoveryPage, roles: STAFF_ROLES },
  '/nutrition': { title: 'التغذية والترطيب', Page: NutritionPage, roles: STAFF_ROLES },
  '/wellness': { title: 'النوم والجاهزية والتعب', Page: WellnessPage, roles: STAFF_ROLES },
  '/performance': { title: 'مختبر الأداء', Page: PerformancePage, roles: STAFF_ROLES },
  '/supplements': { title: 'ذكاء المكملات', Page: SupplementsPage, roles: STAFF_ROLES },
  '/team': { title: 'الفريق والمدرب', Page: TeamPage, roles: COACH_ROLES },
  '/specialist': { title: 'لوحة أخصائي التغذية', Page: SpecialistPage, roles: NUTRITION_ROLES },
  '/study': { title: 'الدراسة التجريبية', Page: StudyPage, roles: STAFF_ROLES },
  '/profile': { title: 'الملف الشخصي', Page: ProfilePage, roles: STAFF_ROLES },
};

export default function App() {
  const route = useRoute();
  const session = useSession();
  const role = session?.profile?.role;
  const entry = pages[route];
  const canView =
    Boolean(entry?.open) ||
    Boolean(
      session &&
        role &&
        role !== 'player' &&
        (!entry?.roles || entry.roles.includes(role)),
    );

  return (
    <div className="app-bg relative min-h-dvh overflow-x-clip">
      <div aria-hidden="true" className="app-grid pointer-events-none absolute inset-0" />
      <div className="relative">
        <Navbar />
        {!entry ? (
          <main><HeroSection /></main>
        ) : (
          <AppShell route={route} title={entry.title}>
            {canView ? (
              <entry.Page key={`${route}-${session?.profile?.id ?? ''}`} />
            ) : !session ? (
              <Notice>هذه الصفحة تتطلب تسجيل الدخول. <a className="font-bold text-gold underline" href="#/login">سجّل الدخول</a></Notice>
            ) : role === 'player' ? (
              <Notice>حسابات اللاعبين متاحة عبر تطبيق الهاتف فقط.</Notice>
            ) : (
              <Notice>ليس لديك صلاحية للوصول إلى هذه الصفحة.</Notice>
            )}
          </AppShell>
        )}
      </div>
    </div>
  );
}
