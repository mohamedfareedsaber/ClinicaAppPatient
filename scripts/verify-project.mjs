import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const read = (path) => readFileSync(join(root, path), "utf8");
const failures = [];
const assert = (condition, message) => {
  if (!condition) failures.push(message);
};

const packageJson = JSON.parse(read("package.json"));
const serviceFiles = [
  "src/api/services/auth.ts",
  "src/api/services/booking.ts",
  "src/api/services/catalog.ts",
  "src/api/services/emr.ts",
  "src/api/services/index.ts",
  "src/api/services/notifications.ts",
  "src/api/services/paged.ts",
  "src/api/services/profile.ts",
  "src/api/services/results.ts",
];
const productionFiles = [
  "app.config.ts",
  "app/_layout.tsx",
  "app/(auth)/login.tsx",
  "app/notifications.tsx",
  "app/update-required.tsx",
  "app/maintenance.tsx",
  "src/api/endpoints.ts",
  "src/api/client.ts",
  "src/api/types.ts",
  "src/api/url.ts",
  "src/config/env.ts",
  "plugins/withClinicaPinnedSsl.js",
  "src/lib/query.ts",
  "src/lib/patient-code.ts",
  "src/lib/push.ts",
  "src/lib/ssl-pinning.ts",
  "src/store/session.ts",
  ...serviceFiles,
];

for (const file of productionFiles) {
  assert(existsSync(join(root, file)), `Missing production file: ${file}`);
}

assert(
  existsSync(join(root, "package-lock.json")),
  "package-lock.json is required",
);
assert(
  !existsSync(join(root, "pnpm-lock.yaml")),
  "pnpm-lock.yaml must not coexist with npm",
);
assert(
  !existsSync(join(root, "yarn.lock")),
  "yarn.lock must not coexist with npm",
);
assert(
  packageJson.scripts?.start === "node scripts/expo-start.mjs",
  "Expo start command is invalid",
);
assert(
  packageJson.scripts?.android === "node scripts/expo-start.mjs --android",
  "Android command is invalid",
);
assert(
  packageJson.scripts?.ios === "node scripts/expo-start.mjs --ios",
  "iOS command is invalid",
);
assert(
  read("scripts/expo-start.mjs").includes("process.execPath") &&
    (read("scripts/expo-start.mjs").includes("'start', '--dev-client'") ||
      read("scripts/expo-start.mjs").includes('"start", "--dev-client"')),
  "Cross-platform native development-client launcher is missing",
);
assert(
  packageJson.scripts?.["start:go"] === "expo start --go" &&
    packageJson.scripts?.["android:go"] === "expo start --go --android",
  "Explicit UI-only Expo Go commands are missing",
);
assert(
  !Object.values(packageJson.scripts ?? {}).some((script) =>
    /expo (run|prebuild):?|gradle|powershell/i.test(String(script)),
  ),
  "Local native build command found in managed Expo scripts",
);

const coverage = read("docs/API-COVERAGE.md");
const endpointRows = coverage
  .split("\n")
  .filter((line) => /^\|\s*\d+\s*\|/.test(line));
assert(
  endpointRows.length === 40,
  `Expected 40 documented endpoints, found ${endpointRows.length}`,
);
assert(
  existsSync(join(root, "docs/MOBILE-API-QUICK.md")),
  "Current mobile API quick reference is missing",
);

const allSource = productionFiles.map(read).join("\n");
assert(
  !/dev-api\.clinica\.com/i.test(allSource),
  "Placeholder production API URL found",
);
assert(
  !/\bmock(data)?\b/i.test(allSource),
  "Mock data marker found in production source",
);
assert(
  !existsSync(join(root, "src/demo")),
  "Sample-data transport directory must not exist",
);
assert(
  !allSource.includes("EXPO_PUBLIC_DATA_MODE"),
  "Data-mode switch must not exist",
);

const appConfig = read("app.config.ts");
assert(
  !appConfig.includes("withStableAndroidBuild"),
  "Local Gradle plugin found in Expo config",
);
assert(
  appConfig.includes("Production builds require a valid HTTPS API origin"),
  "HTTPS production guard is missing",
);
assert(
  appConfig.includes("process.env.EXPO_PUBLIC_API_URL") &&
    !appConfig.includes("patientApiContract") &&
    !appConfig.includes("api-contract"),
  "Expo config must read the API URL directly from .env",
);
assert(
  existsSync(join(root, ".env")),
  "Complete .env is required in the delivery",
);
assert(existsSync(join(root, ".env.example")), ".env.example is required");
assert(existsSync(join(root, ".easignore")), ".easignore is required");
const dotEnv = read(".env");
assert(
  dotEnv.includes(
    "EXPO_PUBLIC_API_URL=https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1",
  ) && !dotEnv.includes("EXPO_PUBLIC_API_PREFIX"),
  ".env is not configured for the deployed patient API",
);
assert(
  dotEnv.includes(
    "EXPO_PUBLIC_API_CERT_SHA1=4634DC6EB3A73CD2024935D9FC4EFA26DE08A488",
  ),
  ".env is missing the configured API certificate fingerprint",
);
assert(
  dotEnv.includes(
    "EXPO_PUBLIC_API_SSL_PUBLIC_KEY_HASHES=0U/G8eSvQM7zx3DB4mNXV0ll/MkylGPI6nUox0ciWBA=",
  ),
  ".env is missing the configured SSL public key hash",
);
assert(
  appConfig.includes("process.env.EXPO_PUBLIC_API_CERT_SHA1") &&
    appConfig.includes("./plugins/withClinicaPinnedSsl") &&
    appConfig.includes("host: parsedApiUrl.hostname"),
  "Expo config is not wiring pinned SSL from .env",
);
const pinnedSslPlugin = read("plugins/withClinicaPinnedSsl.js");
assert(
  pinnedSslPlugin.includes("object ClinicaPinnedSsl") &&
    pinnedSslPlugin.includes("sessionHasPinnedCertificate(session)") &&
    pinnedSslPlugin.includes(
      "defaultHostnameVerifier.verify(hostname, session)",
    ),
  "Clinica SSL pinning is not restricted to the configured host and certificate",
);
assert(
  !pinnedSslPlugin.includes("const DEFAULT_HOST") &&
    !pinnedSslPlugin.includes("const DEFAULT_CERT_SHA1") &&
    !pinnedSslPlugin.includes("HrHubPinnedSsl"),
  "HR-specific hidden SSL defaults must not exist in the Clinica plugin",
);
const easIgnoreEntries = read(".easignore")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("#"));
assert(
  !easIgnoreEntries.includes(".env") &&
    easIgnoreEntries.includes("android/") &&
    easIgnoreEntries.includes("ios/"),
  "EAS must receive .env and regenerate native projects from config plugins",
);
assert(
  !existsSync(join(root, "api-contract.json")),
  "Duplicate API contract configuration must not exist",
);
assert(
  !existsSync(join(root, "src/api/services.ts")),
  "Legacy monolithic API service must not coexist with feature services",
);
const runtimeEnv = read("src/config/env.ts");
assert(
  runtimeEnv.includes("process.env.EXPO_PUBLIC_API_URL") &&
    !runtimeEnv.includes("Constants.expoConfig") &&
    !runtimeEnv.includes("extra?.apiUrl"),
  "Runtime API URL must be read directly from .env",
);
const endpointsSource = read("src/api/endpoints.ts");
assert(
  !endpointsSource.includes("api/patient/v1") &&
    !endpointsSource.includes("EXPO_PUBLIC_API"),
  "Endpoint definitions must stay relative to the .env base URL",
);
assert(
  !existsSync(join(root, "android")),
  "Generated Android directory must not be committed",
);
assert(
  !existsSync(join(root, "ios")),
  "Generated iOS directory must not be committed",
);

const login = read("app/(auth)/login.tsx");
const patientCode = read("src/lib/patient-code.ts");
assert(
  patientCode.includes("(\\d+)"),
  "Unbounded numeric patient-code validation is missing",
);
assert(
  patientCode.includes("bareNumber"),
  "Bare patient-number QR support is missing",
);
assert(
  patientCode.includes("patientCodeKeys"),
  "Structured QR payload support is missing",
);
assert(
  !/\\d\{\d+,?\d*\}/.test(patientCode),
  "Patient code must not impose a digit limit",
);
assert(
  !login.includes("maxLength="),
  "Patient-code input must not limit the number of digits",
);
assert(
  login.includes("result.raw"),
  "Raw native QR payload fallback is missing",
);
assert(
  login.includes("onMountError"),
  "Camera startup failures are not handled",
);
assert(login.includes("restartCamera"), "Camera restart flow is missing");
assert(
  login.includes("developmentToolsEnabled"),
  "Development rate-limit reset is not gated",
);
assert(
  !login.includes("manualCode"),
  "Patient-code login must be removed from the login screen",
);
assert(
  login.includes("scanQr"),
  "QR scan action is missing",
);
assert(
  !read("app/(auth)/_layout.tsx").includes("<Stack.Screen"),
  "Auth route declarations must be auto-discovered to avoid stale route warnings",
);
const developmentConfig = read("src/config/development.ts");
assert(
  developmentConfig.includes("__DEV__ && !env.isProduction"),
  "Development tools are not protected by both build guards",
);
const apiDebug = read("src/store/api-debug.ts");
const apiDebugScreen = read("app/developer/api-requests.tsx");
assert(
  apiDebug.includes("developmentToolsEnabled"),
  "API request monitor is not development-gated",
);
assert(
  apiDebug.includes("<redacted>"),
  "API request monitor does not redact protected values",
);
assert(
  apiDebugScreen.includes("if (!developmentToolsEnabled)") &&
    apiDebugScreen.includes("<Redirect"),
  "API request screen is reachable in production",
);
const client = read("src/api/client.ts");
assert(
  apiDebugScreen.includes("env.apiUrl") && client.includes("[API] Base URL:"),
  "Development diagnostics do not expose the resolved API base URL",
);
assert(
  client.includes("headers.set('Accept-Language'") ||
    client.includes('headers.set("Accept-Language"'),
  "Accept-Language header is missing",
);
assert(
  client.includes("authlessRequest"),
  "Bind/session authorization exclusion is missing",
);
assert(
  client.includes("!isAuthlessEndpoint(config.url)"),
  "Bind/session responses must not trigger protected-request renewal",
);
assert(
  client.includes("X-Min-App-Version") || client.includes("x-min-app-version"),
  "Minimum-version gate is missing",
);

const push = read("src/lib/push.ts");
assert(
  push.includes("ExecutionEnvironment.StoreClient"),
  "Expo Go push guard is missing",
);
assert(
  !push.includes("if (isExpoGo) return true"),
  "Expo Go must not report fake push success",
);
assert(
  push.includes("getDevicePushTokenAsync") &&
    push.includes("notificationService.registerToken"),
  "Native push token registration is missing",
);
assert(
  Boolean(packageJson.dependencies?.["expo-dev-client"]),
  "expo-dev-client is required for real push testing",
);
assert(
  read("eas.json").includes('"developmentClient": true'),
  "EAS development-client profile is missing",
);
assert(
  !read("app/_layout.tsx").includes("from 'expo-notifications'") &&
    !read("app/settings.tsx").includes("from 'expo-notifications'") &&
    !push.includes("import * as Notifications from 'expo-notifications'"),
  "Expo Go must not eagerly import the unsupported remote-push module",
);

const notifications = read("app/notifications.tsx");
assert(
  notifications.includes("try {") && notifications.includes("setActionError"),
  "Notification action errors are not handled",
);

const services = serviceFiles.map(read).join("\n");
assert(
  services.includes('list: (scope: "upcoming" | "past"') &&
    !services.includes('"cancelled"'),
  "Reservation scope must match upcoming|past from the deployed API",
);
assert(
  !`${services}\n${client}`.includes("patientId"),
  "Frontend requests must never send patientId",
);
assert(
  services.includes("result.unbound !== true"),
  "Device unbind response is not confirmed",
);
const resultsBlock = read("src/api/services/results.ts");
assert(
  !resultsBlock.includes("Content-Type"),
  "Multipart upload must let React Native generate the boundary",
);
assert(
  resultsBlock.includes("Math.min(0.95"),
  "Upload must wait for the server response before reaching 100%",
);
assert(
  resultsBlock.includes("http.post<RequestResult>") &&
    !services.includes("postCreated"),
  "Upload must accept a successful 2xx envelope and validate the returned DTO",
);
const uploadResult = read("app/upload-result.tsx");
assert(
  uploadResult.includes("created.medicalRequestId !== requestId"),
  "Upload response is not verified",
);

const bookingSlot = read("app/booking/slot.tsx");
assert(
  bookingSlot.includes(
    "day.isWorkingDay && !day.isFull && day.availableSlots > 0",
  ),
  "Booking must render only available days",
);
const pagedQuery = read("src/hooks/usePagedQuery.ts");
assert(
  pagedQuery.includes("staleTime: 0") &&
    pagedQuery.includes("refetchOnMount: 'always'"),
  "Clinical paged lists must perform a fresh GET when opened",
);

const i18n = read("src/i18n/index.ts");
const arBlock = i18n.match(/const ar = \{([\s\S]*?)\}\s+as const;/)?.[1] ?? "";
const enBlock = i18n.match(/const en:[^{]+\{([\s\S]*?)\n\};/)?.[1] ?? "";
const keys = (block) =>
  [...block.matchAll(/^\s{2}([A-Za-z][A-Za-z0-9]*):/gm)]
    .map((match) => match[1])
    .sort();
assert(
  JSON.stringify(keys(arBlock)) === JSON.stringify(keys(enBlock)),
  "Translation keys do not match",
);

const pagedScreens = [
  "app/(tabs)/reservations.tsx",
  "app/notifications.tsx",
  "app/booking/doctors.tsx",
  ...readdirSync(join(root, "app/emr"))
    .filter((name) =>
      [
        "visits.tsx",
        "prescriptions.tsx",
        "requests.tsx",
        "diagnoses.tsx",
        "reports.tsx",
        "attachments.tsx",
        "follow-ups.tsx",
        "instructions.tsx",
      ].includes(name),
    )
    .map((name) => `app/emr/${name}`),
];
for (const screen of pagedScreens) {
  assert(
    read(screen).includes("PagedFlatList"),
    `${screen} is not virtualized`,
  );
}

if (failures.length) {
  for (const failure of failures) console.error(`✗ ${failure}`);
  process.exitCode = 1;
} else {
  console.log("✓ Production source verification passed");
}
