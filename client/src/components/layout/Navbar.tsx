import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Button from '../ui/Button';
import { navigate, useRoute } from '../../lib/router';
import { useSession } from '../../lib/store';
import { navLinks } from '../../data/landing';

function Brand() {
  return (
    <a href="#/" className="flex min-w-0 items-center gap-3">
      <span className="latin grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-light to-gold text-xl font-extrabold text-deep">
        N
      </span>
      <span className="min-w-0">
        <span className="latin block text-[13px] leading-tight font-bold sm:text-[15px]">NutriRecovery Performance</span>
        <span className="mt-0.5 block text-[11px] text-muted sm:text-xs">استشفاء • تغذية • أداء</span>
      </span>
    </a>
  );
}

function NavLinks({ className, route, onNavigate }: { className: string; route: string; onNavigate?: () => void }) {
  return (
    <ul className={className}>
      {navLinks.map(({ label, href }) => (
        <li key={label}>
          <a
            href={href}
            onClick={onNavigate}
            aria-current={href === `#${route}` ? 'page' : undefined}
            className={`block py-2 whitespace-nowrap transition-colors hover:text-white ${href === `#${route}` ? 'font-bold text-white' : 'text-muted'}`}
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const route = useRoute();
  const session = useSession();
  const cta = () => {
    setOpen(false);
    navigate(session ? '/dashboard' : '/register');
  };
  const ctaLabel = session ? 'لوحتي' : 'ابدأ مجاناً';

  return (
    <header className="relative z-20 border-b border-line bg-deep/50 backdrop-blur-md">
      <nav aria-label="التنقل الرئيسي" className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Brand />
        <NavLinks route={route} className="hidden items-center gap-7 text-sm xl:flex" />
        
        <div className="flex shrink-0 items-center gap-3">
          {!session && <a href="#/login" className="hidden text-sm font-bold text-muted hover:text-white sm:block">دخول</a>}
          <div className="hidden sm:block">
            <Button onClick={cta}>{ctaLabel}</Button>
          </div>
          <button
            type="button"
            className="glass grid size-11 cursor-pointer place-items-center rounded-xl xl:hidden"
            aria-label={open ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full border-b border-line bg-deep px-4 py-4 shadow-2xl sm:px-6 xl:hidden">
          <NavLinks route={route} onNavigate={() => setOpen(false)} className="divide-y divide-line text-base [&_a]:py-3" />
          {!session && <a href="#/login" onClick={() => setOpen(false)} className="block py-3 font-bold text-gold">تسجيل الدخول</a>}
          <Button className="mt-4 w-full sm:hidden" onClick={cta}>{ctaLabel}</Button>
        </div>
      )}
    </header>
  );
}
