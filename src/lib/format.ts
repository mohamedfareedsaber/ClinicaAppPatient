import { useSessionStore } from '@/store/session';
import { bookingAnchorDate } from '@/lib/clinicTime';

function activeLocale() {
  return useSessionStore.getState().language === 'en' ? 'en-US' : 'ar-EG';
}

const CALENDAR_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True when the API sent a plain clinic calendar day (`yyyy-MM-dd`). */
export function isCalendarDateString(value: string): boolean {
  return CALENDAR_DATE.test(value.trim());
}

/**
 * Parse `yyyy-MM-dd` as a local calendar day on any device/timezone.
 * (Avoid `new Date('yyyy-MM-dd')` — that is UTC midnight and can shift the day.)
 */
export function parseCalendarDate(value: string): Date | null {
  const match = CALENDAR_DATE.exec(value.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

/** Combine clinic calendar day + `HH:mm[:ss]` in local time. */
export function parseCalendarDateTime(date: string, time: string): Date | null {
  const base = parseCalendarDate(date);
  if (!base) return null;

  const [hourValue, minuteValue = '0', secondValue = '0'] = time.trim().split(':');
  const hour = Number(hourValue);
  const minute = Number(minuteValue);
  const second = Number(secondValue.split('.')[0]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute) || !Number.isFinite(second)) {
    return null;
  }

  const combined = new Date(base);
  combined.setHours(hour, minute, second, 0);
  return combined;
}

/** Parse API date fields: calendar days locally, ISO timestamps as instants. */
export function parseApiDate(value: string): Date | null {
  const trimmed = value.trim();
  const datePrefix = trimmed.slice(0, 10);
  if (isCalendarDateString(datePrefix)) {
    return parseCalendarDate(datePrefix);
  }

  const instant = new Date(trimmed);
  return Number.isNaN(instant.getTime()) ? null : instant;
}

export function formatDate(value?: string | null, locale = activeLocale()): string {
  if (!value) return '—';
  const date = parseApiDate(value);
  if (!date) return value;
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(date);
}

export function formatDay(value: string, locale = activeLocale()) {
  const normalized = value.trim().slice(0, 10);
  const date = parseCalendarDate(normalized) ?? parseApiDate(value);
  if (!date) {
    return { weekday: '—', day: '—', month: '—' };
  }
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
  const timestamp = parseApiDate(value)?.getTime();
  if (timestamp === undefined || !Number.isFinite(timestamp)) return value;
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

/** yyyy-MM-dd on the device calendar — avoids UTC day shifts from toISOString(). */
export function localCalendarDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Today's clinic calendar day on this device. */
export function todayCalendarDate(): string {
  return localCalendarDate(new Date());
}

/** Add whole calendar days to `yyyy-MM-dd` without UTC shifts. */
export function addCalendarDays(date: string, days: number): string {
  const base = parseCalendarDate(date.slice(0, 10));
  if (!base) return date;
  base.setDate(base.getDate() + days);
  return localCalendarDate(base);
}

/** Inclusive calendar-day distance between two `yyyy-MM-dd` values. */
export function calendarDaysBetween(from: string, to: string): number | null {
  const start = parseCalendarDate(from.slice(0, 10));
  const end = parseCalendarDate(to.slice(0, 10));
  if (!start || !end) return null;
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

/** Clinic API: max span between `from` and `to` on available-days (API contract §6.5). */
export const BOOKING_MAX_RANGE_DAYS = 60;

/** Default window for available-days — matches backend 30-day availability docs. */
export const AVAILABILITY_QUERY_DAYS = 30;

export function bookingAvailabilityRange(
  spanDays: number = AVAILABILITY_QUERY_DAYS
): { from: string; to: string } {
  // Keep at most 59 day gaps so clock skew / inclusive counting stays under the 60-day cap.
  const safeSpan = Math.min(Math.max(spanDays, 1), BOOKING_MAX_RANGE_DAYS - 1);
  const from = bookingAnchorDate();
  const to = addCalendarDays(from, safeSpan - 1);
  return { from, to };
}

/** @deprecated Prefer bookingAvailabilityRange — kept for older imports/tests. */
export function dateRange30Days() {
  return bookingAvailabilityRange(30);
}
