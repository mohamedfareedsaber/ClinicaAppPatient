/** Ma3n clinic operates on Egypt calendar days regardless of the patient device TZ. */
export const CLINIC_TIME_ZONE = 'Africa/Cairo';

/** Format any instant as `yyyy-MM-dd` on the clinic calendar. */
export function clinicCalendarDate(instant: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(instant);
}

/** Today on the clinic calendar (Africa/Cairo). */
export function todayClinicDate(): string {
  return clinicCalendarDate(new Date());
}

let syncedClinicDate: string | null = null;

/** Learn clinic "today" from an HTTP `Date` response header. */
export function syncClinicDateFromHttpDate(httpDate: string | undefined): void {
  if (!httpDate) return;
  const parsed = new Date(httpDate);
  if (Number.isNaN(parsed.getTime())) return;
  syncedClinicDate = clinicCalendarDate(parsed);
}

/** Best clinic anchor for booking queries: synced server day, else clinic today. */
export function bookingAnchorDate(): string {
  return syncedClinicDate ?? todayClinicDate();
}

export function resetBookingAnchorForTests(): void {
  syncedClinicDate = null;
}
