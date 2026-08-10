import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  AvailableDay,
  Branch,
  Doctor,
  DoctorDetails,
  DoctorSlots,
  Lookup,
} from "@/api/types";
import { env } from "@/config/env";

import { getPaged } from "./paged";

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
  ) =>
    http.get<AvailableDay[]>(endpoints.availableDays(doctorId), {
      params: { branchId, from, to },
    }),
  slots: (doctorId: number, branchId: number, date: string) =>
    http.get<DoctorSlots>(endpoints.slots(doctorId), {
      params: { branchId, date },
    }),
};
