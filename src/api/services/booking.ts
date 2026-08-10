import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type { CreateReservationRequest, Reservation } from "@/api/types";
import { env } from "@/config/env";

import { getPaged } from "./paged";

export const bookingService = {
  list: (scope: "upcoming" | "past", page = 1) =>
    getPaged<Reservation>(endpoints.reservations, {
      scope,
      page,
      pageSize: env.pageSize,
    }),
  details: (id: number) => http.get<Reservation>(endpoints.reservation(id)),
  create: (request: CreateReservationRequest) =>
    http.post<Reservation>(endpoints.reservations, request),
  cancel: (id: number, reason?: string) =>
    http.post<Reservation>(endpoints.cancelReservation(id), { reason }),
  reschedule: (
    id: number,
    request: Pick<
      CreateReservationRequest,
      "visitDate" | "fromTime" | "toTime" | "idempotencyKey"
    >,
  ) => http.post<Reservation>(endpoints.rescheduleReservation(id), request),
};
