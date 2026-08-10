import { deviceMetadata, http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import { ApiError } from "@/api/errors";
import type {
  AuthSession,
  BindDeviceRequest,
  BooleanResult,
} from "@/api/types";
import { getOrCreateDeviceId, getStoredDeviceId } from "@/store/session";

export const authService = {
  async bind(
    patientCode: string,
    pushToken?: string | null,
  ): Promise<AuthSession> {
    const request: BindDeviceRequest = {
      patientCode,
      deviceId: await getOrCreateDeviceId(),
      ...deviceMetadata,
      pushToken,
    };
    return http.post<AuthSession>(endpoints.bindDevice, request);
  },

  async open(pushToken?: string | null): Promise<AuthSession | null> {
    const deviceId = await getStoredDeviceId();
    if (!deviceId) return null;
    return http.post<AuthSession>(endpoints.openSession, {
      deviceId,
      appVersion: deviceMetadata.appVersion,
      pushToken,
    });
  },

  async unbind() {
    const result = await http.post<BooleanResult>(endpoints.unbindDevice);
    if (result.unbound !== true) {
      throw new ApiError(
        "INVALID_UNBIND_RESPONSE",
        "The backend did not confirm device unbinding.",
      );
    }
    return result;
  },
};
