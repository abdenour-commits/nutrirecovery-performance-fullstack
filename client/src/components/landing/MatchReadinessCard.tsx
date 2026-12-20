import { Droplet, HeartPulse, Moon } from 'lucide-react';
import Badge from '../ui/Badge';
import BiometricCard from './BiometricCard';
import ReadinessGauge from './ReadinessGauge';
import type { ReadinessView } from '../../data/landing';

const rings = [18, 28, 38, 48];

export default function MatchReadinessCard({ data }: { data: ReadinessView }) {
  const { score, badge, restingHeartRate, sleepQuality, hydrationLiters } = data;

  return (
    <article
      aria-labelledby="readiness-title"
      className="relative isolate overflow-hidden rounded-[2rem] border border-line bg-gradient-to-br from-[#5a1426]/90 via-secondary/90 to-deep/95 p-5 shadow-[0_30px_90px_-25px_rgb(180_20_55/0.55)] backdrop-blur-xl transition duration-500 hover:-translate-y-1 sm:p-7"
    >
      <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute top-[42%] left-1/2 -z-10 w-[130%] -translate-x-1/2 -translate-y-1/2">
        {rings.map((r) => (
          <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="rgb(255 255 255 / 0.07)" strokeWidth="0.25" />
        ))}
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute -top-20 -left-16 -z-10 size-64 rounded-full bg-[#d11f45]/30 blur-3xl" />

      {/* RTL flex: the heading is first (top right), the badge last (top left). */}
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="latin block text-[10px] font-semibold tracking-[0.08em] whitespace-nowrap sm:tracking-[0.18em] text-muted">MATCH DAY • READY</p>
          <h2 id="readiness-title" className="mt-1 text-xl font-bold sm:text-2xl">
            جاهزية المباراة
          </h2>
        </div>
        <Badge tone="solid" className="latin shrink-0">
          {score === null ? badge : `${badge} ${Math.round(score)}%`}
        </Badge>
      </header>

      <div className="py-7 sm:py-9">
        <ReadinessGauge value={score} label="جاهزية عضلية" />
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <BiometricCard icon={HeartPulse} label="نبض الاستشفاء">
          <span className="latin">
            {restingHeartRate ?? '—'} <small className="text-[0.7em] font-medium text-muted">bpm</small>
          </span>
        </BiometricCard>
        <BiometricCard icon={Moon} label="جودة النوم">
          <span className="latin">{sleepQuality ?? '—'} / 10</span>
        </BiometricCard>
        <BiometricCard icon={Droplet} label="الترطيب">
          <bdi className="latin">{hydrationLiters ?? '—'}</bdi> <span className="text-[0.75em] font-medium text-muted">لتر</span>
        </BiometricCard>
      </div>
    </article>
  );
}
