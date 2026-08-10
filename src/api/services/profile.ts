import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type { PatientProfile, UpdateContactRequest } from "@/api/types";

export const profileService = {
  me: () => http.get<PatientProfile>(endpoints.me),
  update: (request: UpdateContactRequest) =>
    http.put<PatientProfile>(endpoints.contact, request),
};
