import type { ReactNode } from 'react';

const tones = {
  solid: 'bg-gold text-deep',
  glass: 'glass text-gold-light',
};

interface BadgeProps {
  children: ReactNode;
  tone?: keyof typeof tones;
  className?: string;
}

export default function Badge({ children, tone = 'glass', className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
