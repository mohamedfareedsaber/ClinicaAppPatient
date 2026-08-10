import type { AxiosProgressEvent } from "axios";

import { http } from "@/api/client";
import { endpoints } from "@/api/endpoints";
import type {
  BooleanResult,
  PendingRequest,
  RequestResult,
  UploadAsset,
} from "@/api/types";

export const resultsService = {
  pending: () => http.get<PendingRequest[]>(endpoints.pendingResults),
  list: (requestId: number) =>
    http.get<RequestResult[]>(endpoints.requestResults(requestId)),
  downloadPath: (requestId: number, resultId: number) =>
    endpoints.resultDownload(requestId, resultId),
  upload: (
    requestId: number,
    asset: UploadAsset,
    note?: string,
    onProgress?: (progress: number) => void,
  ) => {
    const form = new FormData();
    form.append("file", {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType,
    } as unknown as Blob);
    if (note?.trim()) form.append("note", note.trim());
    return http.post<RequestResult>(endpoints.requestResults(requestId), form, {
      onUploadProgress: (event: AxiosProgressEvent) => {
        if (event.total)
          onProgress?.(Math.min(0.95, event.loaded / event.total));
      },
    });
  },
  delete: (requestId: number, resultId: number) =>
    http.delete<BooleanResult>(endpoints.deleteResult(requestId, resultId)),
};
