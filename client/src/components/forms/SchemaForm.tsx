import { CheckCircle2, Loader2 } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import Button from '../ui/Button';
import DataView from '../data/DataView';
import { Notice } from '../app/ui';
import { enumLabels, label } from '../../data/labels';
import { schemas, type Field, type SchemaName } from '../../data/schemas';
import { describeError } from '../../lib/errors';

type Raw = string | boolean;
export interface Option { value: string; label: string }

interface SchemaFormProps<B, R> {
  schema: SchemaName;
  onSubmit: (body: B) => Promise<R>;
  submitLabel: string;
  /** Values supplied by the page; these fields are not shown. */
  fixed?: Record<string, unknown>;
  /** Current record, for edit forms. */
  initial?: object;
  /** 'changes' sends only edited fields (PATCH). */
  send?: 'all' | 'changes';
  options?: Record<string, Option[]>;
  onSuccess?: (result: R) => void;
  showResult?: boolean;
}

const pad = (n: number) => String(n).padStart(2, '0');

function toRaw(field: Field, value: unknown): Raw {
  if (field.kind === 'boolean') return Boolean(value ?? field.default ?? false);
  if (value === null || value === undefined) return '';
  if (field.kind === 'lines') return (value as string[]).join('\n');
  if (field.kind === 'json') return JSON.stringify(value, null, 2);
  if (field.kind === 'datetime') {
    const d = new Date(value as string);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return String(value);
}

/** Converts input text to the JSON type the document declares. undefined = leave out. */
function parse(field: Field, raw: Raw): unknown {
  if (typeof raw === 'boolean') return raw;
  const text = raw.trim();
  if (!text) return undefined;
  switch (field.kind) {
    case 'integer':
    case 'number': {
      const n = Number(text);
      if (field.gt !== undefined && n <= field.gt) throw new Error(`${label(field.name)}: يجب أن تكون القيمة أكبر من ${field.gt}`);
      return n;
    }
    case 'time':
      return text.length === 5 ? `${text}:00` : text;
    case 'lines':
      return text.split('\n').map((l) => l.trim()).filter(Boolean);
    case 'json': {
      let value: unknown;
      try { value = JSON.parse(text); } catch { throw new Error(`${label(field.name)}: صيغة JSON غير صحيحة`); }
      const isArray = Array.isArray(value);
      if (typeof value !== 'object' || value === null || isArray !== (field.json === 'array'))
        throw new Error(`${label(field.name)}: المطلوب ${field.json === 'array' ? 'مصفوفة [ ]' : 'كائن { }'}`);
      return value;
    }
    case 'datetime':
      return new Date(text).toISOString();
    default:
      return text;
  }
}

const inputClass =
  'w-full rounded-xl border border-line bg-deep/70 px-3 py-2.5 text-sm text-white placeholder:text-muted/60 focus:border-gold focus:outline-none';

export default function SchemaForm<B, R>({ schema, onSubmit, submitLabel, fixed = {}, initial, send = 'all', options = {}, onSuccess, showResult = true }: SchemaFormProps<B, R>) {
  const uid = useId();
  const fields = (schemas[schema] as Field[]).filter((f) => !(f.name in fixed));
  const start = () => Object.fromEntries(fields.map((f) => [f.name, toRaw(f, (initial as Record<string, unknown> | undefined)?.[f.name])]));
  const [values, setValues] = useState<Record<string, Raw>>(start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ data: R } | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setResult(null);
    try {
      const body: Record<string, unknown> = { ...fixed };
      const before = start();
      for (const field of fields) {
        const raw = values[field.name];
        if (send === 'changes') {
          if (raw === before[field.name]) continue;
          const parsed = parse(field, raw);
          if (parsed !== undefined) body[field.name] = parsed;
          else if (field.kind === 'lines') body[field.name] = [];
          else if (field.nullable) body[field.name] = null;
        } else {
          const parsed = parse(field, raw);
          if (parsed !== undefined) body[field.name] = parsed;
        }
      }
      if (send === 'changes' && Object.keys(body).length === Object.keys(fixed).length) throw new Error('لم تغيّر أي حقل.');
      setBusy(true);
      const data = await onSubmit(body as B);
      setResult({ data });
      onSuccess?.(data);
    } catch (e) {
      setError(describeError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => {
          const id = `${uid}-${field.name}`;
          const required = field.required && send === 'all';
          const set = (v: Raw) => setValues((old) => ({ ...old, [field.name]: v }));
          const value = values[field.name] as string;
          const choices = options[field.name] ?? field.options?.map((o) => ({ value: o, label: enumLabels[o] ?? o }));
          const wide = field.kind === 'json' || field.kind === 'lines';

          if (field.kind === 'boolean')
            return (
              <label key={field.name} className="flex items-center gap-3 self-end py-2.5 text-sm">
                <input type="checkbox" className="size-4 accent-gold" checked={Boolean(values[field.name])} onChange={(e) => set(e.target.checked)} />
                {label(field.name)}
              </label>
            );

          return (
            <div key={field.name} className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
              <label htmlFor={id} className="mb-1.5 block text-xs font-bold text-muted">
                {label(field.name)}
                {required && <span className="text-gold"> *</span>}
              </label>
              {choices ? (
                <select id={id} className={inputClass} required={required} value={value} onChange={(e) => set(e.target.value)}>
                  <option value="">{field.default !== undefined ? `الافتراضي (${enumLabels[String(field.default)] ?? field.default})` : '— اختر —'}</option>
                  {choices.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
                </select>
              ) : wide ? (
                <textarea
                  id={id}
                  rows={field.kind === 'json' ? 4 : 3}
                  dir={field.kind === 'json' ? 'ltr' : 'auto'}
                  className={`${inputClass} ${field.kind === 'json' ? 'font-mono' : ''}`}
                  placeholder={field.kind === 'json' ? (field.json === 'array' ? '[ { } ]' : '{ }') : 'عنصر واحد في كل سطر'}
                  required={required}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              ) : (
                <input
                  id={id}
                  className={inputClass}
                  type={{ integer: 'number', number: 'number', date: 'date', datetime: 'datetime-local', time: 'time', email: 'email', password: 'password' }[field.kind as string] ?? 'text'}
                  dir={field.kind === 'string' ? 'auto' : 'ltr'}
                  step={field.kind === 'number' ? 'any' : undefined}
                  min={field.min ?? field.gt}
                  max={field.max}
                  minLength={field.minLength}
                  maxLength={field.maxLength}
                  placeholder={field.default !== undefined ? String(field.default) : field.kind === 'uuid' ? 'UUID' : undefined}
                  required={required}
                  value={value}
                  onChange={(e) => set(e.target.value)}
                />
              )}
              {field.hint && <p className="latin mt-1 block text-[11px] text-muted">{field.hint}</p>}
            </div>
          );
        })}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <Button type="submit" disabled={busy} icon={busy ? <Loader2 className="size-4 animate-spin" /> : undefined}>
        {submitLabel}
      </Button>
      {result && (
        <div role="status" className="space-y-3 rounded-2xl border border-gold/40 bg-gold/10 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-gold-light">
            <CheckCircle2 className="size-4" /> تم بنجاح
          </p>
          {showResult && typeof result.data === 'object' && result.data !== null && <DataView data={result.data} />}
        </div>
      )}
    </form>
  );
}
