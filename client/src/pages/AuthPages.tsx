import { useState, type FormEvent } from 'react';
import { Check, Dumbbell, Salad, type LucideIcon } from 'lucide-react';
import { authApi } from '../services/api';
import { setSession } from '../services/session';
import { navigate } from '../lib/router';
import { describeError } from '../lib/errors';
import { useSession } from '../lib/store';
import SchemaForm from '../components/forms/SchemaForm';
import { Notice, Panel, QueryView, useQuery } from '../components/app/ui';
import DataView from '../components/data/DataView';
import Button from '../components/ui/Button';
import type {
  AuthUser,
  ChangePasswordRequest,
  DevTokenRequest,
  ProfileUpdate,
  SignupRequest,
  TokenResponse,
} from '../types/api';

const devLogin = import.meta.env.VITE_ENABLE_DEV_LOGIN === 'true';

const inputClass =
  'w-full rounded-xl border border-line bg-deep/70 px-3 py-2.5 text-sm text-white placeholder:text-muted/60 focus:border-gold focus:outline-none';

const usernamePattern = /^[a-z0-9._-]{3,32}$/i;

type SignupRole = 'coach' | 'nutritionist';

const signupRoles: { value: SignupRole; label: string; description: string; icon: LucideIcon }[] = [
  {
    value: 'coach',
    label: 'مدرب',
    description: 'إدارة الفرق واللاعبين ومتابعة الأداء والاستشفاء',
    icon: Dumbbell,
  },
  {
    value: 'nutritionist',
    label: 'أخصائي تغذية',
    description: 'إعداد الخطط الغذائية وتقييم المكملات والتغذية',
    icon: Salad,
  },
];

function RoleSelect({
  value,
  onChange,
  error,
}: {
  value: SignupRole | '';
  onChange: (value: SignupRole) => void;
  error: string;
}) {
  return (
    <fieldset className="min-w-0 sm:col-span-2">
      <legend className="mb-1.5 block text-xs font-bold text-muted">الدور المهني *</legend>
      <div role="radiogroup" aria-label="الدور المهني" className="grid gap-3 sm:grid-cols-2">
        {signupRoles.map(({ value: option, label, description, icon: Icon }) => {
          const selected = value === option;
          return (
            <label
              key={option}
              className={`group relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition duration-200 ${
                selected
                  ? 'border-gold bg-gold/10 shadow-[0_0_0_1px_rgb(197_160_40/0.35)]'
                  : 'border-line bg-deep/60 hover:border-gold/50 hover:bg-white/5'
              }`}
            >
              <input
                type="radio"
                name="signup-role"
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                className="sr-only"
              />
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-xl transition ${
                  selected ? 'bg-gold text-deep' : 'bg-white/5 text-muted group-hover:text-white'
                }`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className={`block text-sm font-bold ${selected ? 'text-gold-light' : 'text-white'}`}>
                    {label}
                  </span>
                  <span
                    className={`grid size-5 shrink-0 place-items-center rounded-full border transition ${
                      selected ? 'border-gold bg-gold text-deep' : 'border-line text-transparent'
                    }`}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{description}</span>
              </span>
            </label>
          );
        })}
      </div>
      {error && <p className="mt-1.5 text-xs text-red-300" role="alert">{error}</p>}
    </fieldset>
  );
}

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-muted">{label}</label>
      {children}
      {hint && <p className="mt-1 text-[11px] text-muted">{hint}</p>}
    </div>
  );
}

function applyAuth(response: { access_token: string; refresh_token?: string; user: AuthUser }) {
  setSession({ accessToken: response.access_token, refreshToken: response.refresh_token, profile: response.user });
  navigate('/dashboard');
}

function LoginForm() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await authApi.login({ username: username.trim(), password });
      applyAuth(response);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field id="login-username" label="اسم المستخدم أو البريد الإلكتروني">
        <input id="login-username" dir="ltr" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} className={inputClass} />
      </Field>
      <Field id="login-password" label="كلمة المرور">
        <input id="login-password" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </Field>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={busy}>تسجيل الدخول</Button>
    </form>
  );
}

function SignupForm() {
  const [role, setRole] = useState<SignupRole | ''>('');
  const [roleError, setRoleError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [language, setLanguage] = useState('fr');
  const [usernameState, setUsernameState] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function checkUsername() {
    const value = username.trim();
    if (!value) return setUsernameState('idle');
    if (!usernamePattern.test(value)) return setUsernameState('invalid');
    setUsernameState('checking');
    try {
      const result = await authApi.checkUsername(value);
      setUsernameState(result.available ? 'available' : 'taken');
    } catch {
      setUsernameState('idle');
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!role) {
      setRoleError('يرجى اختيار الدور المهني.');
      return;
    }
    setRoleError('');
    if (!usernamePattern.test(username.trim())) {
      setError('اسم المستخدم: من 3 إلى 32 حرفاً (a-z 0-9 . _ -).');
      return;
    }
    if (password.length < 8) {
      setError('كلمة المرور: 8 أحرف على الأقل.');
      return;
    }
    const body: SignupRequest = { username: username.trim(), password, role };
    if (email.trim()) body.email = email.trim();
    if (fullName.trim()) body.full_name = fullName.trim();
    if (phone.trim()) body.phone = phone.trim();
    body.preferred_language = language;

    setBusy(true);
    try {
      const response = await authApi.signup(body);
      applyAuth(response);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  const usernameHint =
    usernameState === 'available' ? 'الاسم متاح.' :
    usernameState === 'taken' ? 'الاسم مستخدم بالفعل.' :
    usernameState === 'invalid' ? 'من 3 إلى 32 حرفاً (a-z 0-9 . _ -).' :
    usernameState === 'checking' ? 'جارٍ التحقق…' :
    'من 3 إلى 32 حرفاً (a-z 0-9 . _ -).';

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <RoleSelect value={role} onChange={(value) => { setRole(value); setRoleError(''); }} error={roleError} />
        <Field id="signup-username" label="اسم المستخدم *" hint={usernameHint}>
          <input id="signup-username" dir="ltr" autoComplete="username" required value={username} onChange={(e) => { setUsername(e.target.value); setUsernameState('idle'); }} onBlur={checkUsername} className={inputClass} />
        </Field>
        <Field id="signup-password" label="كلمة المرور *" hint="8 أحرف على الأقل.">
          <input id="signup-password" type="password" dir="ltr" autoComplete="new-password" required minLength={8} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
        </Field>
        <Field id="signup-email" label="البريد الإلكتروني" hint="اختياري — افتراضياً <username>@users.local.">
          <input id="signup-email" type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </Field>
        <Field id="signup-fullname" label="الاسم الكامل">
          <input id="signup-fullname" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
        </Field>
        <Field id="signup-phone" label="الهاتف">
          <input id="signup-phone" dir="ltr" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </Field>
        <Field id="signup-language" label="اللغة المفضلة">
          <select id="signup-language" className={inputClass} value={language} onChange={(e) => setLanguage(e.target.value)}>
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
            <option value="en">English</option>
          </select>
        </Field>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={busy}>إنشاء الحساب</Button>
    </form>
  );
}

function LegacyDevLogin() {
  return (
    <Panel title="دخول التطوير (قديم)" note="يصدر الخادم رمزاً لأي معرّف مستخدم. لم يعد مدعوماً في الإنتاج.">
      <SchemaForm<DevTokenRequest, TokenResponse>
        schema="DevTokenRequest"
        submitLabel="إصدار رمز والدخول"
        showResult={false}
        onSubmit={(body) => authApi.devToken(body)}
        onSuccess={(r) => {
          const profile: AuthUser = {
            id: r.profile.id,
            username: r.profile.username ?? r.profile.email,
            email: r.profile.email,
            full_name: r.profile.full_name,
            role: r.profile.role,
            phone: r.profile.phone,
            preferred_language: r.profile.preferred_language,
            avatar_url: r.profile.avatar_url,
          };
          setSession({ accessToken: r.access_token, profile });
          navigate('/dashboard');
        }}
      />
    </Panel>
  );
}

export function LoginPage() {
  return (
    <>
      <Panel title="تسجيل الدخول" note="أدخل اسم المستخدم (أو البريد الإلكتروني) وكلمة المرور.">
        <LoginForm />
        <p className="mt-4 text-sm text-muted">ليس لديك حساب؟ <a className="font-bold text-gold underline" href="#/register">أنشئ حسابك</a></p>
      </Panel>
      {devLogin && <LegacyDevLogin />}
    </>
  );
}

export function RegisterPage() {
  return (
    <Panel title="إنشاء حساب" note="أنشئ حساب مدرب أو أخصائي تغذية. حسابات اللاعبين متاحة عبر تطبيق الهاتف فقط.">
      <SignupForm />
      <p className="mt-4 text-sm text-muted">لديك حساب بالفعل؟ <a className="font-bold text-gold underline" href="#/login">سجّل الدخول</a></p>
    </Panel>
  );
}

export function ProfilePage() {
  const session = useSession();
  const me = useQuery('me-profile', (s) => authApi.fullProfile(s));
  return (
    <>
      <Panel title="ملفي">
        <QueryView query={me}>
          {(profile: AuthUser) => (
            <div className="space-y-6">
              <DataView data={profile} />
              <h3 className="border-t border-line pt-5 font-bold">تعديل الملف</h3>
              <SchemaForm<ProfileUpdate, AuthUser>
                schema="ProfileUpdate"
                initial={profile}
                send="changes"
                submitLabel="حفظ التغييرات"
                showResult={false}
                onSubmit={(body) => authApi.updateMe(body)}
                onSuccess={(updated) => {
                  if (session) setSession({ ...session, profile: updated });
                  me.reload();
                }}
              />
            </div>
          )}
        </QueryView>
      </Panel>
      <Panel title="تغيير كلمة المرور" note="تبقى الجلسات والرموز الحالية صالحة حتى انتهاء صلاحيتها.">
        <SchemaForm<ChangePasswordRequest, { detail: string }>
          schema="ChangePasswordRequest"
          submitLabel="تحديث كلمة المرور"
          onSubmit={(body) => authApi.changePassword(body)}
        />
      </Panel>
    </>
  );
}
