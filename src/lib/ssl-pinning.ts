import { initializeSslPinning, isSslPinningAvailable } from "react-native-ssl-public-key-pinning";

import { env } from "@/config/env";

function parsePublicKeyHashes(value: string | undefined): string[] {
  return (value ?? "")
    .split(/[,\n;]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function isIpv4Host(hostname: string): boolean {
  return /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname);
}

const sslPinningHost = new URL(env.apiUrl).hostname;
const sslPinningHashes = parsePublicKeyHashes(
  process.env.EXPO_PUBLIC_API_SSL_PUBLIC_KEY_HASHES,
);

function normalizePinningHashes(hashes: string[]): string[] {
  if (hashes.length >= 2) {
    return hashes;
  }

  const firstHash = hashes[0];
  if (hashes.length === 1 && firstHash) {
    return [firstHash, firstHash];
  }

  return [];
}

async function initializeSslPinningIfAvailable(): Promise<void> {
  // Self-signed HTTPS on a raw IPv4 host is trusted by ClinicaPinnedSsl on Android.
  // Public-key pinning libraries still require a system-trusted chain first, so skip
  // them here to avoid rejecting the clinic API certificate.
  if (isIpv4Host(sslPinningHost)) {
    if (__DEV__) {
      console.info(
        `[SSL] Skipping JS public-key pinning for IPv4 host ${sslPinningHost}; native ClinicaPinnedSsl handles trust.`,
      );
    }
    return;
  }

  if (!isSslPinningAvailable()) {
    return;
  }

  const publicKeyHashes = normalizePinningHashes(sslPinningHashes);
  if (publicKeyHashes.length === 0) {
    return;
  }

  await initializeSslPinning({
    [sslPinningHost]: {
      includeSubdomains: false,
      publicKeyHashes,
    },
  });
}

export const sslPinningReady = initializeSslPinningIfAvailable().catch((error) => {
  if (__DEV__) {
    console.warn("[SSL] Pinning initialization failed:", error);
  }
});
