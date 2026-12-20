import AndroidDownload from './AndroidDownload';
import HeroContent from './HeroContent';
import MatchReadinessCard from './MatchReadinessCard';
import MetricsBar from './MetricsBar';
import { useReadiness } from '../../hooks/useReadiness';

export default function HeroSection() {
  const readiness = useReadiness();

  return (
    <section id="home" className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8 lg:pt-20">
      {/* RTL grid: the first column sits on the right, the dashboard on the left. */}
      <div className="grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10 xl:gap-20">
        <HeroContent />
        <div className="animate-rise mx-auto w-full max-w-xl [animation-delay:150ms]">
          <MatchReadinessCard data={readiness} />
        </div>
      </div>
      <MetricsBar />
      <AndroidDownload />
    </section>
  );
}
