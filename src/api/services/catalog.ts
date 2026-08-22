import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  AvailableDay,
  Branch,
  Doctor,
  DoctorDetails,
  DoctorSlots,
  Lookup,
  WorkingDay,
} from "@/api/types";
import { env } from "@/config/env";
import { isBookingDateRangeError } from "@/lib/apiMessage";
import { availableDaysFromSchedule } from "@/lib/bookingDays";
import { bookingAnchorDate } from "@/lib/clinicTime";
import { addCalendarDays } from "@/lib/format";

import { getPaged } from "./paged";

function availableDaysUrl(
  doctorId: number,
  branchId: number,
  range?: { from: string; to: string },
) {
  const search = new URLSearchParams();
  search.set("branchId", String(branchId));
  if (range) {
    search.set("from", range.from);
    search.set("to", range.to);
  }
  return `${endpoints.availableDays(doctorId)}?${search.toString()}`;
}

async function requestAvailableDays(
  doctorId: number,
  branchId: number,
  range?: { from: string; to: string },
) {
  const url = availableDaysUrl(doctorId, branchId, range);
  if (__DEV__) {
    console.info(`[booking] GET ${url}`);
  }
  return http.get<AvailableDay[]>(url);
}

export const catalogService = {
  branches: () => http.get<Branch[]>(endpoints.branches),
  specialties: (branchId?: number) =>
    http.get<Lookup[]>(endpoints.specialties, { params: { branchId } }),
  doctors: (
    page = 1,
    search?: string,
    specialtyId?: number,
    branchId?: number,
  ) =>
    getPaged<Doctor>(endpoints.doctors, {
      page,
      pageSize: env.pageSize,
      search,
      specialtyId,
      branchId,
    }),
  doctor: (id: number) => http.get<DoctorDetails>(endpoints.doctor(id)),
  availableDays: (
    doctorId: number,
    branchId: number,
    from: string,
    to: string,
  ) => requestAvailableDays(doctorId, branchId, { from, to }),
  /**
   * Load calendar days for booking. If the backend rejects the date window,
   * fall back to the doctor's weekly schedule so any normal device can still book.
   */
  availableDaysForBooking: async (
    doctorId: number,
    branchId: number,
    workingDays?: WorkingDay[],
  ) => {
    let lastError: unknown;
    const from = bookingAnchorDate();
    const to = addCalendarDays(from, 29);
    const attempts: Array<() => Promise<AvailableDay[]>> = [
      () => requestAvailableDays(doctorId, branchId),
      () => requestAvailableDays(doctorId, branchId, { from, to }),
    ];

    for (const attempt of attempts) {
      try {
        return await attempt();
      } catch (error) {
        lastError = error;
        if (!isBookingDateRangeError(error)) throw error;
      }
    }

    const fallback = availableDaysFromSchedule(workingDays, from);
    if (fallback.length > 0) {
      if (__DEV__) {
        console.info(
          `[booking] available-days rejected; using doctor schedule (${fallback.length} days from ${from})`,
        );
      }
      return fallback;
    }

    throw lastError;
  },
  slots: (doctorId: number, branchId: number, date: string) =>
    http.get<DoctorSlots>(endpoints.slots(doctorId), {
      params: { branchId, date },
    }),
};
