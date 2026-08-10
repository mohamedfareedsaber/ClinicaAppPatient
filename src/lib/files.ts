import Constants from "expo-constants";
import { File } from "expo-file-system";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

import { buildApiUrl } from "@/api/url";
import { env } from "@/config/env";
import { getOrCreateDeviceId, useSessionStore } from "@/store/session";

function safeFileName(fileName: string) {
  const cleaned = fileName.replace(/[^\p{L}\p{N}._-]+/gu, "_").slice(-100);
  return cleaned || `medical-file-${Date.now()}`;
}

export async function downloadAuthorizedFile(
  url: string,
  fileName: string,
  onProgress?: (progress: number) => void,
) {
  const token = useSessionStore.getState().accessToken;
  const language = useSessionStore.getState().language;
  const deviceId = await getOrCreateDeviceId();
  const cacheDirectory = FileSystem.cacheDirectory;
  if (!cacheDirectory)
    throw new Error("The device cache directory is unavailable.");

  const destination = `${cacheDirectory}${safeFileName(fileName)}`;
  const download = FileSystem.createDownloadResumable(
    buildApiUrl(env.apiUrl, url),
    destination,
    {
      headers: {
        Accept: "*/*",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        "X-Device-Id": deviceId,
        "Accept-Language": language,
        "X-App-Version": Constants.expoConfig?.version ?? "1.0.0",
        "X-Platform": Platform.OS,
      },
    },
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (totalBytesExpectedToWrite > 0) {
        onProgress?.(totalBytesWritten / totalBytesExpectedToWrite);
      }
    },
  );

  const result = await download.downloadAsync();
  if (!result) throw new Error("The medical file download did not complete.");
  return result;
}

export async function shareDownloadedFile(uri: string, mimeType?: string) {
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(uri, {
    mimeType,
    dialogTitle: "فتح أو حفظ الملف الطبي | Open medical file",
  });
  return true;
}

export function deleteCachedFile(uri?: string) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Cache cleanup is best effort and must never block the medical workflow.
  }
}
