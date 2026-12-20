import { Play, Sparkles } from 'lucide-react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import { navigate } from '../../lib/router';
import { getSession } from '../../services/session';

export default function HeroContent() {
  return (
    <div className="animate-rise">
      <Badge>
        <Sparkles className="size-4" aria-hidden="true" />
        منصة ناشئة للاعبي كرة القدم
      </Badge>
      <h1 className="mt-6 text-[2.75rem] leading-[1.3] font-extrabold sm:text-6xl sm:leading-[1.3] xl:text-7xl xl:leading-[1.3]">
        استشفاء أسرع.
        <span className="block text-gold">أداء أقوى.</span>
      </h1>
      <p className="mt-6 max-w-xl text-base leading-[2] text-muted sm:text-lg sm:leading-[2]">
        نحوّل بيانات جسمك، حملك التدريبي، ونومك إلى بروتوكول استشفاء وتغذية مصمم لك وحدك – لأن الفوز لا يُصنع في المباراة
        فقط، بل في الساعات التي بعدها.
      </p>
      <div className="mt-9 flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={() => navigate(getSession() ? '/wellness' : '/register')}>ابدأ تقييمك مجاناً</Button>
        <Button size="lg" variant="glass" onClick={() => navigate('/recovery')} icon={<Play className="size-4 -scale-x-100 fill-current" aria-hidden="true" />}>
          اكتشف البروتوكولات
        </Button>
      </div>
    </div>
  );
}
