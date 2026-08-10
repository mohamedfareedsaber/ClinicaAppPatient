import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  BooleanResult,
  CountResult,
  PatientNotification,
} from "@/api/types";
import { env } from "@/config/env";

import { getPaged } from "./paged";

export const notificationService = {
  list: (page = 1, unreadOnly = false) =>
    getPaged<PatientNotification>(endpoints.notifications, {
      page,
      pageSize: env.pageSize,
      unreadOnly,
    }),
  unreadCount: () => http.get<CountResult>(endpoints.unreadCount),
  read: (id: number) =>
    http.post<BooleanResult>(endpoints.readNotification(id)),
  readAll: () => http.post<BooleanResult>(endpoints.readAllNotifications),
  registerToken: (pushToken: string, provider: "fcm" | "apns") =>
    http.post<BooleanResult>(endpoints.registerPushToken, {
      pushToken,
      provider,
    }),
};
