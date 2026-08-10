import { api } from "@/api/client";
import { ApiError } from "@/api/errors";
import type { ApiEnvelope, PageMeta } from "@/api/types";

export interface PagedResponse<T> {
  data: T[];
  meta?: PageMeta | null;
}

export async function getPaged<T>(
  url: string,
  params?: Record<string, unknown>,
): Promise<PagedResponse<T>> {
  const response = await api.get<ApiEnvelope<T[]>>(url, { params });
  if (!response.data.ok || response.data.data === null) {
    throw new ApiError(
      response.data.error?.code ?? "UNKNOWN_ERROR",
      response.data.error?.message ?? "Unknown API error",
      response.status,
      response.data.error?.fields ?? undefined,
    );
  }
  return { data: response.data.data, meta: response.data.meta };
}
