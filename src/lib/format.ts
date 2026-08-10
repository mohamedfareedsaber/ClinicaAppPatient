import { useSessionStore } from '@/store/session';

function activeLocale() {
  return useSessionStore.getState().language === 'en' ? 'en-US' : 'ar-EG';
}

export function formatDate(value?: string | null, locale = activeLocale()): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function formatDay(value: string, locale = activeLocale()) {
  const date = new Date(value);
  return {
    weekday: new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat(locale, { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat(locale, { month: 'short' }).format(date)
  };
}

export function formatTime(value?: string | null, locale = activeLocale()): string {
  if (!value) return '—';
  const [hourValue, minute = '00'] = value.split(':');
  const hour = Number(hourValue);
  if (!Number.isFinite(hour)) return value;
  const date = new Date();
  date.setHours(hour, Number(minute), 0, 0);
  return new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

export function formatRelativeTime(
  value: string,
  now: number,
  locale = activeLocale()
): string {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return value;
  const elapsedSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (elapsedSeconds < 60) return formatter.format(-elapsedSeconds, 'second');
  const minutes = Math.floor(elapsedSeconds / 60);
  if (minutes < 60) return formatter.format(-minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return formatter.format(-hours, 'hour');
  const days = Math.floor(hours / 24);
  if (days < 30) return formatter.format(-days, 'day');
  return formatDate(value, locale);
}

export function fileSize(bytes?: number): string {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function initials(name?: string | null): string {
  const cleaned = (name ?? '').replace(/^(د\.?|دكتور|Dr\.?|Doctor)\s*/i, '').trim();
  return cleaned.slice(0, 1) || 'م';
}

export function localizedName(
  nameAr: string | null | undefined,
  nameEn: string | null | undefined,
  language: 'ar' | 'en'
): string {
  if (language === 'en' && nameEn?.trim()) return nameEn.trim();
  return nameAr?.trim() || nameEn?.trim() || '—';
}

export function dateRange30Days() {
  const from = new Date();
  const to = new Date();
  to.setDate(to.getDate() + 29);
  const iso = (date: Date) => date.toISOString().slice(0, 10);
  return { from: iso(from), to: iso(to) };
}
