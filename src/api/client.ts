import axios, {
  AxiosError,
  AxiosHeaders,
  create,
  isCancel,
  isAxiosError,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";
import Constants from "expo-constants";
import * as Device from "expo-device";
import { Platform } from "react-native";

import { endpoints } from "@/api/endpoints";
import { ApiError, errorCodes } from "@/api/errors";
import type { ApiEnvelope, AuthSession } from "@/api/types";
import { buildApiUrl } from "@/api/url";
import { env } from "@/config/env";
import { syncClinicDateFromHttpDate } from "@/lib/clinicTime";
import { beginApiRequest, finishApiRequest } from "@/store/api-debug";
import { getOrCreateDeviceId, useSessionStore } from "@/store/session";
import { useRuntimeStore } from "@/store/runtime";
import { sslPinningReady } from "@/lib/ssl-pinning";

const appVersion = Constants.expoConfig?.version ?? "1.0.0";

export const api = create({
  baseURL: env.apiUrl,
  timeout: env.requestTimeoutMs,
  headers: {
    Accept: "application/json",
    "X-App-Version": appVersion,
    "X-Platform": Platform.OS,
  },
});

if (__DEV__) {
  console.info(`[API] Base URL: ${env.apiUrl}`);
}

let refreshPromise: Promise<string> | null = null;

type DebuggableRequestConfig = InternalAxiosRequestConfig & {
  _apiDebugId?: string | null;
  _sessionRetried?: boolean;
};

function isAuthlessEndpoint(url?: string): boolean {
  return url === endpoints.bindDevice || url === endpoints.openSession;
}

function unwrap<T>(response: { data: ApiEnvelope<T>; status?: number; config?: { method?: string; url?: string } }): T {
  if (!response.data.ok || response.data.data === null) {
    if (__DEV__) {
      console.warn(
        `[API] ${response.config?.method?.toUpperCase() ?? "GET"} ${response.config?.url ?? "?"} → ${response.data.error?.code ?? "UNKNOWN_ERROR"}: ${response.data.error?.message ?? "Unknown API error"}`,
      );
    }
    throw new ApiError(
      response.data.error?.code ?? "UNKNOWN_ERROR",
      response.data.error?.message ?? "Unknown API error",
      response.status,
      response.data.error?.fields ?? undefined,
    );
  }
  return response.data.data;
}

function retryAfterSeconds(value: unknown): number | undefined {
  const seconds = Number(value);
  return Number.isFinite(seconds) && seconds > 0 ? seconds : undefined;
}

function isVersionLower(current: string, minimum: string): boolean {
  const parse = (value: string) => {
    const stableVersion = value.split("-", 1)[0] ?? "0";
    return stableVersion
      .split(".")
      .slice(0, 3)
      .map((part) => Number(part) || 0);
  };
  const currentParts = parse(current);
  const minimumParts = parse(minimum);
  for (let index = 0; index < 3; index += 1) {
    if ((currentParts[index] ?? 0) < (minimumParts[index] ?? 0)) return true;
    if ((currentParts[index] ?? 0) > (minimumParts[index] ?? 0)) return false;
  }
  return false;
}

function enforceMinimumVersion(headers: unknown) {
  const rawMinimum =
    headers instanceof AxiosHeaders
      ? headers.get("x-min-app-version")
      : headers && typeof headers === "object"
        ? (headers as Record<string, unknown>)["x-min-app-version"]
        : undefined;
  const minimum =
    typeof rawMinimum === "string"
      ? rawMinimum.trim()
      : String(rawMinimum ?? "").trim();
  if (minimum && isVersionLower(appVersion, minimum)) {
    useRuntimeStore.getState().requireUpdate(minimum);
    throw new ApiError(
      "APP_VERSION_TOO_OLD",
      "A newer app version is required.",
      426,
    );
  }
}

async function renewSession(): Promise<string> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    await sslPinningReady;
    const deviceId = await getOrCreateDeviceId();
    const debugId = beginApiRequest({
      method: "POST",
      path: endpoints.openSession,
      data: { deviceId, appVersion },
    });
    try {
      const response = await axios.post<ApiEnvelope<AuthSession>>(
        buildApiUrl(env.apiUrl, endpoints.openSession),
        { deviceId, appVersion },
        {
          timeout: env.requestTimeoutMs,
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            "X-Device-Id": deviceId,
            "Accept-Language": useSessionStore.getState().language,
            "X-App-Version": appVersion,
            "X-Platform": Platform.OS,
          },
        },
      );
      finishApiRequest(debugId, {
        state: "success",
        status: response.status,
        data: response.data,
        requestId: response.headers["x-request-id"],
      });
      const session = unwrap(response);
      await useSessionStore.getState().setSession(session);
      return session.accessToken;
    } catch (error) {
      const axiosError = isAxiosError(error) ? error : null;
      finishApiRequest(debugId, {
        state: "error",
        status: axiosError?.response?.status,
        error,
        requestId: axiosError?.response?.headers["x-request-id"],
      });
      throw error;
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

api.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  await sslPinningReady;
  const token = useSessionStore.getState().accessToken;
  const deviceId = await getOrCreateDeviceId();
  const headers = AxiosHeaders.from(config.headers);
  const authlessRequest = isAuthlessEndpoint(config.url);
  headers.set("X-Device-Id", deviceId);
  headers.set("Accept-Language", useSessionStore.getState().language);
  if (token && !authlessRequest)
    headers.set("Authorization", `Bearer ${token}`);
  else headers.delete("Authorization");
  config.headers = headers;
  (config as DebuggableRequestConfig)._apiDebugId = beginApiRequest({
    method: config.method,
    path: config.url,
    params: config.params,
    data: config.data,
  });
  return config;
});

api.interceptors.response.use(
  (response) => {
    syncClinicDateFromHttpDate(
      String(response.headers["date"] ?? response.headers["Date"] ?? ""),
    );
    finishApiRequest((response.config as DebuggableRequestConfig)._apiDebugId, {
      state: "success",
      status: response.status,
      data: response.data,
      requestId: response.headers["x-request-id"],
    });
    enforceMinimumVersion(response.headers);
    return response;
  },
  async (error: AxiosError<ApiEnvelope<unknown>>) => {
    const config = error.config as DebuggableRequestConfig | undefined;

    finishApiRequest(config?._apiDebugId, {
      state: "error",
      status: error.response?.status,
      error,
      requestId: error.response?.headers["x-request-id"],
    });

    enforceMinimumVersion(error.response?.headers);

    syncClinicDateFromHttpDate(
      String(error.response?.headers?.["date"] ?? error.response?.headers?.["Date"] ?? ""),
    );

    if (
      error.response?.status === 401 &&
      config &&
      !config._sessionRetried &&
      !isAuthlessEndpoint(config.url)
    ) {
      config._sessionRetried = true;
      try {
        const token = await renewSession();
        config.headers = AxiosHeaders.from(config.headers);
        config.headers.set("Authorization", `Bearer ${token}`);
        return api.request(config);
      } catch (renewError) {
        if (isAxiosError(renewError) && !renewError.response) {
          throw new ApiError(
            renewError.code === "ECONNABORTED" ? "TIMEOUT" : "NETWORK_ERROR",
            renewError.code === "ECONNABORTED"
              ? "Request timed out. Check your connection and try again."
              : "Could not reach the clinic server. Check your internet connection and try again.",
          );
        }
        await useSessionStore.getState().clearSession();
      }
    }

    if (isCancel(error)) {
      throw new ApiError("CANCELLED", "Request cancelled");
    }

    if (error.code === "ECONNABORTED") {
      throw new ApiError(
        "TIMEOUT",
        "Request timed out. Check your connection and try again.",
      );
    }

    if (!error.response) {
      throw new ApiError(
        "NETWORK_ERROR",
        "Could not reach the clinic server. Check your internet connection and try again.",
      );
    }

    const body = error.response.data;
    const retryAfter = retryAfterSeconds(error.response.headers["retry-after"]);
    if (
      error.response.status === 426 ||
      body?.error?.code === errorCodes.appVersionTooOld
    ) {
      useRuntimeStore
        .getState()
        .requireUpdate(
          String(error.response.headers["x-min-app-version"] ?? "required"),
        );
    }
    if (
      error.response.status === 503 ||
      body?.error?.code === errorCodes.serviceUnavailable
    ) {
      useRuntimeStore.getState().showMaintenance(retryAfter);
    }
    if (body?.error?.code === "DEVICE_REVOKED") {
      await useSessionStore.getState().clearSession();
    }
    if (__DEV__) {
      console.warn(
        `[API] ${config?.method?.toUpperCase() ?? "GET"} ${config?.url ?? "?"} → ${body?.error?.code ?? error.response.status}: ${body?.error?.message ?? "Request failed"}`,
      );
    }
    throw new ApiError(
      body?.error?.code ?? `HTTP_${error.response.status}`,
      body?.error?.message ?? "Request failed",
      error.response.status,
      body?.error?.fields ?? undefined,
      // Bind attempts are limited to 5 / 10 minutes on the backend.
      body?.error?.code === errorCodes.tooManyAttempts ||
        error.response.status === 429
        ? (retryAfter ?? 600)
        : retryAfter,
      String(error.response.headers["x-request-id"] ?? ""),
    );
  },
);

async function requestWithGetRetry<T>(config: AxiosRequestConfig): Promise<T> {
  const delays = [0, 1000, 2000, 4000];
  let lastError: unknown;

  for (const delay of delays) {
    if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
    try {
      const response = await api.request<ApiEnvelope<T>>(config);
      return unwrap(response);
    } catch (error) {
      lastError = error;
      const retryable =
        error instanceof ApiError &&
        (error.code === "NETWORK_ERROR" ||
          error.code === "TIMEOUT" ||
          (error.status !== undefined && error.status >= 500));
      if (!retryable) throw error;
    }
  }

  throw lastError;
}

export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    requestWithGetRetry<T>({ ...config, method: "GET", url }),
  post: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    unwrap(await api.post<ApiEnvelope<T>>(url, data, config)),
  postCreated: async <T>(
    url: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ) => {
    const response = await api.post<ApiEnvelope<T>>(url, data, config);
    if (response.status !== 201) {
      throw new ApiError(
        "INVALID_CREATE_RESPONSE",
        `Expected HTTP 201 but received ${response.status}.`,
        response.status,
      );
    }
    return unwrap(response);
  },
  put: async <T>(url: string, data?: unknown, config?: AxiosRequestConfig) =>
    unwrap(await api.put<ApiEnvelope<T>>(url, data, config)),
  delete: async <T>(url: string, config?: AxiosRequestConfig) =>
    unwrap(await api.delete<ApiEnvelope<T>>(url, config)),
};

export const deviceMetadata = {
  platform: Platform.OS,
  deviceName: Device.deviceName,
  osVersion: Device.osVersion,
  appVersion,
};
