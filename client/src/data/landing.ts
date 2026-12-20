/** Static preview data from the design specification. Not real measurements or verified claims. */
export const navLinks = [
  { label: 'الرئيسية', href: '#/' },
  { label: 'بروتوكولات الاستشفاء', href: '#/recovery' },
  { label: 'التغذية المخصصة', href: '#/nutrition' },
  { label: 'الدراسة التجريبية', href: '#/study' },
  { label: 'لوحة اللاعب', href: '#/dashboard' },
];

export const metrics = [
  { value: '92%', label: 'تحسن الاستشفاء', highlight: true },
  { value: '48h', label: 'بروتوكول متكامل', highlight: false },
  { value: '350+', label: 'لاعب في الدراسة', highlight: false },
];

export interface ReadinessView {
  /** 0–100 */
  score: number | null;
  badge: string;
  restingHeartRate: number | null;
  sleepQuality: number | null;
  hydrationLiters: number | null;
}

export const readinessPreview: ReadinessView = {
  score: 87,
  badge: 'READY',
  restingHeartRate: 52,
  sleepQuality: 8.2,
  hydrationLiters: 2.4,
};
