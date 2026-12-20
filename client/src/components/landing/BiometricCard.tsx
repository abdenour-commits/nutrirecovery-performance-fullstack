import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface BiometricCardProps {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}

export default function BiometricCard({ icon: Icon, label, children }: BiometricCardProps) {
  return (
    <div className="glass flex min-w-0 flex-col items-center gap-2 rounded-2xl px-1.5 py-4 text-center transition duration-300 hover:-translate-y-1 hover:border-gold/45">
      <Icon className="size-5 text-gold-light" aria-hidden="true" />
      <p className="text-[11px] leading-snug text-muted sm:text-xs">{label}</p>
      <p className="text-sm font-bold whitespace-nowrap sm:text-lg">{children}</p>
    </div>
  );
}
