const patientCodeKeys = [
  "patientCode",
  "patient_code",
  "code",
  "patientNumber",
  "patient_number",
] as const;

/**
 * Extract a canonical patient code without imposing a numeric-length limit.
 * Clinic QR generators may emit a plain PT code, a bare patient number, a URL,
 * JSON, or a larger text payload containing the code.
 */
export function extractPatientCode(value: string): string | null {
  const candidates = new Set<string>();
  const addCandidate = (candidate: unknown) => {
    if (typeof candidate === "string" || typeof candidate === "number") {
      candidates.add(String(candidate));
    }
  };

  addCandidate(value);
  try {
    addCandidate(decodeURIComponent(value));
  } catch {
    // A raw QR value does not have to be URI encoded.
  }

  for (const candidate of [...candidates]) {
    try {
      const parsed = JSON.parse(candidate) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const record = parsed as Record<string, unknown>;
        for (const key of patientCodeKeys) addCandidate(record[key]);
      }
    } catch {
      // Plain codes and URLs are expected to fail JSON parsing.
    }

    try {
      const url = new URL(candidate);
      for (const key of patientCodeKeys)
        addCandidate(url.searchParams.get(key));
    } catch {
      // Plain QR payloads are not URLs.
    }
  }

  for (const candidate of candidates) {
    const normalized = normalizeQrText(candidate);
    const directCode = normalized.match(/^PT\s*[-‐‑‒–—−_]\s*(\d+)$/i);
    if (directCode?.[1]) return `PT-${directCode[1]}`;

    const embeddedCode = normalized.match(
      /(?:^|[^A-Z0-9])PT\s*[-‐‑‒–—−_]\s*(\d+)/i,
    );
    if (embeddedCode?.[1]) return `PT-${embeddedCode[1]}`;

    const bareNumber = normalized.replace(/\s/g, "");
    if (/^\d+$/.test(bareNumber)) return `PT-${bareNumber}`;
  }

  return null;
}

function normalizeQrText(value: string): string {
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  return value
    .replace(/[٠-٩]/g, (digit) => String(arabicDigits.indexOf(digit)))
    .replace(/[۰-۹]/g, (digit) => String(persianDigits.indexOf(digit)))
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .trim()
    .toUpperCase();
}
