const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

if (!apiUrl) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is required in .env and must include /api/patient/v1.",
  );
}

if (!apiUrl.endsWith("/api/patient/v1")) {
  throw new Error(
    "EXPO_PUBLIC_API_URL must be the full patient API base ending with /api/patient/v1.",
  );
}

export const env = {
  isProduction: !__DEV__,
  apiUrl,
  requestTimeoutMs: 30_000,
  pageSize: 20,
  maxUploadBytes: 10 * 1024 * 1024,
  allowedUploadExtensions: ["pdf", "jpg", "jpeg", "png"] as const,
};

if (!__DEV__ && !env.apiUrl.startsWith("https://")) {
  throw new Error("A production build requires a valid HTTPS API URL.");
}
