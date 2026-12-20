const RADIUS = 88;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** Presentational only: draws whatever percentage it receives. */
export default function ReadinessGauge({ value, label }: { value: number | null; label: string }) {
  const filled = Math.min(Math.max(value ?? 0, 0), 100);
  const text = value === null ? '—' : `${Math.round(value)}%`;

  return (
    <div role="img" aria-label={`${label}: ${text}`} className="relative mx-auto aspect-square w-48 sm:w-56">
      <svg viewBox="0 0 200 200" className="size-full -rotate-90 overflow-visible">
        <circle cx="100" cy="100" r={RADIUS} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="12" />
        <circle
          cx="100"
          cy="100"
          r={RADIUS}
          fill="none"
          stroke="#C5A028"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - filled / 100)}
          className="drop-shadow-[0_0_10px_rgb(197_160_40/0.45)] transition-[stroke-dashoffset] duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="latin text-5xl font-extrabold sm:text-6xl">{text}</span>
        <span className="mt-1 text-sm text-muted">{label}</span>
      </div>
    </div>
  );
}
