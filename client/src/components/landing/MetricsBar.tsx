import { metrics } from '../../data/landing';

export default function MetricsBar() {
  return (
    <dl className="glass animate-rise mt-14 grid grid-cols-3 divide-x divide-line rounded-3xl py-6 [animation-delay:300ms] sm:py-8 lg:mt-20">
      {metrics.map(({ value, label, highlight }) => (
        <div key={label} className="flex flex-col-reverse items-center justify-end gap-1.5 px-2 text-center">
          <dt className="text-xs leading-relaxed text-muted sm:text-base">{label}</dt>
          <dd className={`latin text-3xl font-extrabold sm:text-5xl ${highlight ? 'text-gold' : 'text-white'}`}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
