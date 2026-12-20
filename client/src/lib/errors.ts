import { ApiError } from '../services/http';

export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.body as { detail?: unknown; error?: unknown; message?: unknown } | null;
    const detail = body?.detail ?? body?.message ?? body?.error;
    let text = '';
    if (typeof detail === 'string') text = detail;
    else if (Array.isArray(detail))
      text = detail.map((d: { loc?: unknown[]; msg?: string }) => `${d.loc?.slice(1).join('.') ?? ''}: ${d.msg ?? ''}`).join(' • ');
    else if (detail) text = JSON.stringify(detail);
    const prefix =
      error.status === 401 ? 'انتهت الجلسة أو الرمز غير صالح' : error.status === 403 ? 'ليست لديك صلاحية لهذا الإجراء' : error.status === 404 ? 'غير موجود' : 'تعذّر تنفيذ الطلب';
    return `${prefix} (${error.status})${text ? ` — ${text}` : ''}`;
  }
  if (error instanceof TypeError) return 'تعذّر الاتصال بالخادم. تحقق من الشبكة أو من إعدادات CORS.';
  return error instanceof Error ? error.message : String(error);
}
