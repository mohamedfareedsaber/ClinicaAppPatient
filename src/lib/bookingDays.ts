import type { AvailableDay, WorkingDay } from '@/api/types';
import { bookingAnchorDate } from '@/lib/clinicTime';
import {
  AVAILABILITY_QUERY_DAYS,
  addCalendarDays,
  parseCalendarDate
} from '@/lib/format';

/**
 * Build bookable clinic days from the doctor's weekly schedule.
 * Used when `/available-days` rejects `from`/`to` (server clock or culture parse).
 * Slot counts are unknown until `/slots` is loaded for the selected day.
 */
export function availableDaysFromSchedule(
  workingDays: WorkingDay[] | undefined,
  from: string = bookingAnchorDate(),
  spanDays: number = AVAILABILITY_QUERY_DAYS
): AvailableDay[] {
  const working = new Set(
    (workingDays ?? [])
      .map((day) => day.dayOfWeek)
      .filter((value) => Number.isInteger(value) && value >= 0 && value <= 6)
  );
  const allowAnyWeekday = working.size === 0;
  const days: AvailableDay[] = [];

  for (let offset = 0; offset < spanDays; offset += 1) {
    const date = addCalendarDays(from, offset);
    const parsed = parseCalendarDate(date);
    if (!parsed) continue;

    // API: 0 = Sunday … 6 = Saturday. `Date#getDay()` matches that for a local Y-M-D.
    const dayOfWeek = parsed.getDay();
    if (!allowAnyWeekday && !working.has(dayOfWeek)) continue;

    days.push({
      date,
      isWorkingDay: true,
      totalSlots: 1,
      availableSlots: 1,
      isFull: false
    });
  }

  return days;
}
