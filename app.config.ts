import type { ExpoConfig, ConfigContext } from "expo/config";
import { isIP } from "node:net";

const API_URL = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
const API_CERT_SHA1 = process.env.EXPO_PUBLIC_API_CERT_SHA1?.trim();
const EAS_PROJECT_ID = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();
const IS_PRODUCTION = process.env.EAS_BUILD_PROFILE === "production";
const ALLOW_LOCAL_HTTP =
  !IS_PRODUCTION && Boolean(API_URL?.startsWith("http://"));
const ANDROID_GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON?.trim();
const IOS_GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_PLIST?.trim();
const sentryPlugins: NonNullable<ExpoConfig["plugins"]> =
  process.env.SENTRY_ORG && process.env.SENTRY_PROJECT
    ? [
        [
          "@sentry/react-native/expo",
          {
            organization: process.env.SENTRY_ORG,
            project: process.env.SENTRY_PROJECT,
            url: "https://sentry.io/",
          },
        ],
      ]
    : [];

if (!API_URL) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is required in .env and must include /api/patient/v1.",
  );
}

if (!API_URL.endsWith("/api/patient/v1")) {
  throw new Error(
    "EXPO_PUBLIC_API_URL must be the full patient API base ending with /api/patient/v1.",
  );
}

let parsedApiUrl: URL;
try {
  parsedApiUrl = new URL(API_URL);
} catch {
  throw new Error("EXPO_PUBLIC_API_URL must be a valid absolute URL.");
}

const API_USES_PINNED_SSL =
  parsedApiUrl.protocol === "https:" && isIP(parsedApiUrl.hostname) === 4;
const normalizedApiCertSha1 = (API_CERT_SHA1 ?? "")
  .replace(/[^A-Fa-f0-9]/g, "")
  .toUpperCase();

if (API_USES_PINNED_SSL && !/^[A-F0-9]{40}$/.test(normalizedApiCertSha1)) {
  throw new Error(
    "EXPO_PUBLIC_API_CERT_SHA1 is required for an HTTPS API on an IPv4 host.",
  );
}

const pinnedSslPlugins: NonNullable<ExpoConfig["plugins"]> = API_USES_PINNED_SSL
  ? [
      [
        "./plugins/withClinicaPinnedSsl",
        {
          host: parsedApiUrl.hostname,
          certificateSha1: normalizedApiCertSha1,
        },
      ],
    ]
  : [];

if (IS_PRODUCTION && !API_URL.startsWith("https://")) {
  throw new Error("Production builds require a valid HTTPS API origin.");
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "معًا كلينك",
  slug: "ma3n-clinic",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "ma3nclinic",
  userInterfaceStyle: "automatic",
  icon: "./assets/images/icon.png",
  ios: {
    supportsTablet: false,
    bundleIdentifier: "com.ma3n.clinic",
    ...(IOS_GOOGLE_SERVICES_FILE
      ? { googleServicesFile: IOS_GOOGLE_SERVICES_FILE }
      : {}),
    infoPlist: {
      NSCameraUsageDescription:
        "نحتاج الكاميرا لمسح رمز الملف الطبي والتقاط نتيجة التحليل.",
      NSPhotoLibraryUsageDescription:
        "نحتاج مكتبة الصور لاختيار نتيجة التحليل.",
      ...(ALLOW_LOCAL_HTTP
        ? {
            NSAppTransportSecurity: {
              NSAllowsLocalNetworking: true,
            },
          }
        : {}),
    },
  },
  android: {
    package: "com.ma3n.clinic",
    ...(ANDROID_GOOGLE_SERVICES_FILE
      ? { googleServicesFile: ANDROID_GOOGLE_SERVICES_FILE }
      : {}),
    adaptiveIcon: {
      foregroundImage: "./assets/images/adaptive-icon.png",
      backgroundColor: "#F4F8FB",
    },
    permissions: ["CAMERA", "POST_NOTIFICATIONS"],
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
    ],
  },
  plugins: [
    "expo-router",
    "expo-secure-store",
    [
      "expo-build-properties",
      {
        android: {
          usesCleartextTraffic: ALLOW_LOCAL_HTTP,
          enableMinifyInReleaseBuilds: true,
          enableShrinkResourcesInReleaseBuilds: true,
          useDayNightTheme: true,
        },
        ios: {
          networkInspector: false,
        },
      },
    ],
    [
      "expo-camera",
      {
        cameraPermission:
          "اسمح لتطبيق معًا كلينك باستخدام الكاميرا لمسح رمز الملف الطبي.",
        microphonePermission: false,
        recordAudioAndroid: false,
      },
    ],
    [
      "expo-image-picker",
      {
        photosPermission:
          "اسمح لتطبيق معًا كلينك باختيار نتيجة التحليل من الصور.",
      },
    ],
    [
      "expo-notifications",
      {
        icon: "./assets/images/notification-icon.png",
        color: "#1780B0",
      },
    ],
    [
      "expo-splash-screen",
      {
        backgroundColor: "#F4F8FB",
        image: "./assets/images/splash.png",
        imageWidth: 160,
      },
    ],
    ...pinnedSslPlugins,
    ...sentryPlugins,
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    ...(EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {}),
  },
});
