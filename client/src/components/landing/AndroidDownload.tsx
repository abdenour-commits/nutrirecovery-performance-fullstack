import { Download } from 'lucide-react';

const APK_URL =
  'https://github.com/abdenour-commits/wassim-apk-/releases/latest/download/NutriRecovery-Performance-v1.0.0-production.apk';

function AndroidIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M17.523 15.3414c-.5511 0-.9993-.4486-.9993-.9997s.4483-.9993.9993-.9993c.5511 0 .9993.4483.9993.9993.0001.5511-.4482.9997-.9993.9997m-11.046 0c-.5511 0-.9993-.4486-.9993-.9997s.4482-.9993.9993-.9993c.551 0 .9993.4483.9993.9993 0 .5511-.4483.9997-.9993.9997m11.4045-6.02l1.9973-3.4592a.416.416 0 00-.1521-.5676.416.416 0 00-.5676.1521l-2.0223 3.503C15.5902 8.2439 13.8533 7.8508 12 7.8508s-3.5902.3931-5.1367 1.0989L4.841 5.4467a.4161.4161 0 00-.5677-.1521.4157.4157 0 00-.1521.5676l1.9973 3.4592C2.6889 11.1867.3432 14.6589 0 18.761h24c-.3435-4.1021-2.6892-7.5743-6.1185-9.4396" />
    </svg>
  );
}

export default function AndroidDownload() {
  return (
    <section aria-labelledby="android-download-title" className="animate-rise mt-14 [animation-delay:450ms] lg:mt-20">
      <div className="glass relative isolate overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-l from-gold/10 via-secondary/70 to-deep/85 px-5 py-8 text-center sm:px-10 sm:py-10">
        <div aria-hidden="true" className="pointer-events-none absolute -top-20 -left-16 -z-10 size-64 rounded-full bg-gold/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-24 -z-10 size-64 rounded-full bg-[#d11f45]/20 blur-3xl" />

        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5">
          <span className="grid size-14 place-items-center rounded-2xl bg-gold text-deep shadow-[0_14px_40px_-12px_rgb(197_160_40/0.8)]">
            <AndroidIcon className="size-8" />
          </span>

          <div className="space-y-2">
            <h2 id="android-download-title" className="text-2xl font-extrabold sm:text-3xl">
              تطبيق الأندرويد
            </h2>
            <p className="text-sm leading-8 text-muted sm:text-base">
              حمّل تطبيق NutriRecovery Performance وابدأ رحلتك نحو أداء رياضي أفضل.
            </p>
          </div>

          <a
            href={APK_URL}
            download="NutriRecovery-Performance-v1.0.0-production.apk"
            className="inline-flex h-14 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-gold px-7 text-base font-bold whitespace-nowrap text-deep shadow-[0_10px_30px_-10px_rgb(197_160_40/0.65)] transition duration-300 hover:-translate-y-0.5 hover:bg-gold-light sm:w-auto"
          >
            <AndroidIcon className="size-5" />
            <Download className="size-5" aria-hidden="true" />
            تحميل التطبيق
          </a>

          <p className="latin text-[11px] font-semibold tracking-[0.12em] text-muted">ANDROID • APK • v1.0.0</p>
        </div>
      </div>
    </section>
  );
}
