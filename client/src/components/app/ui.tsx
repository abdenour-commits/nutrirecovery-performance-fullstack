import { Loader2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { describeError } from '../../lib/errors';
import { useSession } from '../../lib/store';

export function Panel({ title, note, action, children }: { title: string; note?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="glass min-w-0 rounded-3xl p-5 sm:p-6">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

export const Notice = ({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'error' }) => (
  <p
    role={tone === 'error' ? 'alert' : undefined}
    className={`rounded-2xl border p-4 text-sm leading-relaxed ${tone === 'error' ? 'border-red-400/40 bg-red-500/10 text-red-100' : 'border-dashed border-line text-muted'}`}
  >
    {children}
  </p>
);

export const smallButton =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold transition hover:border-gold/60 hover:bg-white/5 disabled:cursor-wait disabled:opacity-60';

/** GET helper. `key` identifies the request; pass null while a required id is missing. */
export function useQuery<T>(key: string | null, load: (signal: AbortSignal) => Promise<T>) {
  const token = useSession()?.accessToken;
  const [tick, setTick] = useState(0);
  // A reload keeps the current data on screen; only a new request key shows the spinner.
  const id = key === null ? null : `${token}|${key}`;
  const [state, setState] = useState<{ id: string; data?: T; error?: string }>({ id: '' });
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (id === null) return;
    const controller = new AbortController();
    loadRef.current(controller.signal).then(
      (data) => !controller.signal.aborted && setState({ id, data }),
      (error: unknown) => !controller.signal.aborted && setState({ id, error: describeError(error) }),
    );
    return () => controller.abort();
  }, [id, tick]);

  const current = id !== null && state.id === id ? state : undefined;
  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { data: current?.data, error: current?.error, loading: id !== null && !current, idle: id === null, reload };
}

interface QueryViewProps<T> {
  query: ReturnType<typeof useQuery<T>>;
  idle?: string;
  empty?: string;
  children: (data: T) => ReactNode;
}

export function QueryView<T>({ query, idle = 'اختر لاعباً من الأعلى لعرض البيانات.', empty = 'لا توجد بيانات بعد.', children }: QueryViewProps<T>) {
  if (query.idle) return <Notice>{idle}</Notice>;
  if (query.loading)
    return (
      <p className="flex items-center gap-2 text-sm text-muted">
        <Loader2 className="size-4 animate-spin" /> جارٍ التحميل…
      </p>
    );
  if (query.error)
    return (
      <div className="space-y-3">
        <Notice tone="error">{query.error}</Notice>
        <button type="button" className={smallButton} onClick={query.reload}>إعادة المحاولة</button>
      </div>
    );
  const data = query.data as T;
  if (Array.isArray(data) && !data.length) return <Notice>{empty}</Notice>;
  return <>{children(data)}</>;
}

/** A form tucked behind a button, so pages stay readable. */
export function Disclosure({ summary, children }: { summary: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className={smallButton} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'إغلاق' : summary}
      </button>
      {open && <div className="mt-4">{children}</div>}
    </div>
  );
}

/** One-click mutation (complete, acknowledge). */
export function ActionButton({ run, children, onDone }: { run: () => Promise<unknown>; children: ReactNode; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <div className="space-y-2">
      <button
        type="button"
        className={smallButton}
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setError('');
          run().then(
            () => { setBusy(false); onDone(); },
            (e: unknown) => { setBusy(false); setError(describeError(e)); },
          );
        }}
      >
        {busy && <Loader2 className="size-3 animate-spin" />}
        {children}
      </button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}
