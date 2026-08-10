import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  Attachment,
  Diagnosis,
  EmrSummary,
  FollowUp,
  MedicalReport,
  MedicalReportDetails,
  MedicalRequest,
  MedicalRequestDetails,
  Prescription,
  PrescriptionDetails,
  Visit,
  VisitDetails,
} from "@/api/types";
import { env } from "@/config/env";

import { getPaged } from "./paged";

export const emrService = {
  summary: () => http.get<EmrSummary>(endpoints.emrSummary),
  visits: (page = 1) =>
    getPaged<Visit>(endpoints.visits, { page, pageSize: env.pageSize }),
  visit: (id: number) => http.get<VisitDetails>(endpoints.visit(id)),
  prescriptions: (page = 1) =>
    getPaged<Prescription>(endpoints.prescriptions, {
      page,
      pageSize: env.pageSize,
    }),
  prescription: (id: number) =>
    http.get<PrescriptionDetails>(endpoints.prescription(id)),
  requests: (page = 1, type: 1 | 2 | 3) =>
    getPaged<MedicalRequest>(endpoints.medicalRequests, {
      page,
      pageSize: env.pageSize,
      type,
    }),
  request: (id: number) =>
    http.get<MedicalRequestDetails>(endpoints.medicalRequest(id)),
  diagnoses: (page = 1) =>
    getPaged<Diagnosis>(endpoints.diagnoses, { page, pageSize: env.pageSize }),
  reports: (page = 1) =>
    getPaged<MedicalReport>(endpoints.reports, {
      page,
      pageSize: env.pageSize,
    }),
  report: (id: number) => http.get<MedicalReportDetails>(endpoints.report(id)),
  attachments: (page = 1) =>
    getPaged<Attachment>(endpoints.attachments, {
      page,
      pageSize: env.pageSize,
    }),
  attachmentDownloadPath: (attachmentId: number, fileId: number) =>
    endpoints.attachmentDownload(attachmentId, fileId),
  followUps: (page = 1) =>
    getPaged<FollowUp>(endpoints.followUps, { page, pageSize: env.pageSize }),
  instructions: (page = 1) =>
    getPaged<MedicalRequest>(endpoints.instructions, {
      page,
      pageSize: env.pageSize,
    }),
};
