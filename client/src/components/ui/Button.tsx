import type { ButtonHTMLAttributes, ReactNode } from 'react';

const variants = {
  primary:
    'bg-gold text-deep shadow-[0_10px_30px_-10px_rgb(197_160_40/0.65)] hover:bg-gold-light hover:-translate-y-0.5',
  glass: 'glass text-white hover:border-white/30 hover:bg-white/10 hover:-translate-y-0.5',
};

const sizes = {
  md: 'h-11 px-6 text-sm',
  lg: 'h-14 px-7 text-base',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full font-bold whitespace-nowrap transition duration-300 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {icon}
      {children}
    </button>
  );
}
