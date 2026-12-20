import { enumLabels, label } from '../../data/labels';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function Value({ name, value }: { name?: string; value: unknown }) {
  if (value === null || value === undefined || value === '') return <span className="text-muted">—</span>;
  if (typeof value === 'boolean') return <span>{value ? 'نعم' : 'لا'}</span>;
  if (typeof value === 'number') return <span className="latin">{value}</span>;
  if (typeof value === 'string') {
    if (name && /(role|category|status|severity|intensity|position|goal|phase|session_type)/.test(name) && enumLabels[value])
      return <span>{enumLabels[value]}</span>;
    if (/^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(Date.parse(value)))
      return <span className="latin">{new Date(value).toLocaleString('en-GB')}</span>;
    return <bdi className="break-words">{value}</bdi>;
  }
  if (Array.isArray(value)) {
    if (!value.length) return <span className="text-muted">لا يوجد</span>;
    return (
      <ul className="space-y-2">
        {value.map((item, i) => (
          <li key={i} className={isRecord(item) ? 'rounded-xl border border-line bg-black/15 p-3' : 'flex gap-2'}>
            {isRecord(item) ? <DataView data={item} /> : (<><span className="text-gold">•</span><Value name={name} value={item} /></>)}
          </li>
        ))}
      </ul>
    );
  }
  return Object.keys(value as object).length ? <DataView data={value as object} /> : <span className="text-muted">—</span>;
}

/** Shows any response object exactly as the server sent it, with Arabic field names. */
export default function DataView({ data, hide = [] }: { data: object; hide?: string[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {Object.entries(data)
        .filter(([key]) => !hide.includes(key))
        .map(([key, value]) => (
          <div key={key} className={`min-w-0 text-sm ${typeof value === 'object' && value !== null ? 'sm:col-span-2' : ''}`}>
            <dt className="mb-0.5 text-xs text-muted">{label(key)}</dt>
            <dd className="font-medium [overflow-wrap:anywhere]">
              <Value name={key} value={value} />
            </dd>
          </div>
        ))}
    </dl>
  );
}
