/** Build the exact URL used by direct downloads and session renewal. */
export function buildApiUrl(baseUrl: string, endpoint: string): string {
  const normalizedBase = baseUrl.trim().replace(/\/+$/, "");
  const normalizedEndpoint = endpoint.trim();
  if (!normalizedBase || !normalizedEndpoint) {
    throw new Error("API base URL and endpoint are required.");
  }
  if (/^https?:\/\//i.test(normalizedEndpoint)) {
    throw new Error("API endpoints must be relative to EXPO_PUBLIC_API_URL.");
  }
  return `${normalizedBase}/${normalizedEndpoint.replace(/^\/+/, "")}`;
}
