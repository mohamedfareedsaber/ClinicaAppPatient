import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const require = createRequire(import.meta.url);

const read = (path) =>
  readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const loadTsModule = (path) => {
  const source = read(path);
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const module = { exports: {} };
  Function("exports", "module", compiled)(module.exports, module);
  return module.exports;
};

const readServices = () =>
  [
    "auth",
    "booking",
    "catalog",
    "emr",
    "notifications",
    "paged",
    "profile",
    "results",
  ]
    .map((name) => read(`src/api/services/${name}.ts`))
    .join("\n");

const endpointPropertyNames = () => {
  const sourceText = read("src/api/endpoints.ts");
  const sourceFile = ts.createSourceFile(
    "endpoints.ts",
    sourceText,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  );
  let names = [];
  const visit = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(sourceFile) === "endpoints"
    ) {
      let initializer = node.initializer;
      while (initializer && ts.isAsExpression(initializer)) {
        initializer = initializer.expression;
      }
      if (initializer && ts.isObjectLiteralExpression(initializer)) {
        names = initializer.properties.map((property) =>
          property.name.getText(sourceFile).replace(/["']/g, ""),
        );
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return names;
};

test("the deployed mobile API contract maps exactly all 40 backend endpoints", () => {
  const rows = read("docs/API-COVERAGE.md")
    .split("\n")
    .filter((line) => /^\|\s*\d+\s*\|/.test(line));
  assert.equal(rows.length, 40);
  assert.match(rows[0], /device\/bind/);
  assert.match(rows[39], /notifications\/read-all/);
  assert.deepEqual(endpointPropertyNames(), [
    "bindDevice",
    "openSession",
    "unbindDevice",
    "me",
    "contact",
    "branches",
    "specialties",
    "doctors",
    "doctor",
    "availableDays",
    "slots",
    "reservations",
    "reservation",
    "cancelReservation",
    "rescheduleReservation",
    "emrSummary",
    "visits",
    "visit",
    "prescriptions",
    "prescription",
    "medicalRequests",
    "medicalRequest",
    "diagnoses",
    "reports",
    "report",
    "attachments",
    "attachmentDownload",
    "followUps",
    "instructions",
    "pendingResults",
    "requestResults",
    "resultDownload",
    "deleteResult",
    "notifications",
    "unreadCount",
    "readNotification",
    "readAllNotifications",
    "registerPushToken",
  ]);
  const quickContract = read("docs/MOBILE-API-QUICK.md");
  assert.match(quickContract, /Base path: `\/api\/patient\/v1\/\.\.\.`/);
  assert.match(
    quickContract,
    /https:\/\/196\.218\.246\.250:2029\/ClinicaV2_BE\/api\/patient\/v1/,
  );

  const { endpoints } = loadTsModule("src/api/endpoints.ts");
  const { buildApiUrl } = loadTsModule("src/api/url.ts");
  const baseUrl = "https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1";
  assert.equal(
    buildApiUrl(baseUrl, endpoints.bindDevice),
    `${baseUrl}/device/bind`,
  );
  assert.equal(
    buildApiUrl(baseUrl, endpoints.attachmentDownload(11, 22)),
    `${baseUrl}/emr/attachments/11/files/22/download`,
  );
  assert.throws(
    () => buildApiUrl(baseUrl, "https://untrusted.example/file"),
    /must be relative/,
  );
  for (const endpoint of Object.values(endpoints)) {
    const path = typeof endpoint === "function" ? endpoint(11, 22) : endpoint;
    const resolved = buildApiUrl(baseUrl, path);
    assert.equal(resolved.startsWith(`${baseUrl}/`), true, resolved);
    assert.equal(
      resolved.indexOf("/api/patient/v1"),
      resolved.lastIndexOf("/api/patient/v1"),
      `Duplicated API prefix: ${resolved}`,
    );
  }
});

test("managed Expo commands are cross-platform and do not run local native builds", () => {
  const packageJson = JSON.parse(read("package.json"));
  const launcher = read("scripts/expo-start.mjs");
  assert.equal(packageJson.scripts.start, "node scripts/expo-start.mjs");
  assert.equal(
    packageJson.scripts.android,
    "node scripts/expo-start.mjs --android",
  );
  assert.equal(packageJson.scripts.ios, "node scripts/expo-start.mjs --ios");
  assert.match(launcher, /process\.execPath/);
  assert.match(launcher, /["']start["'], ["']--dev-client["']/);
  assert.equal(packageJson.scripts["start:go"], "expo start --go");
  assert.doesNotMatch(
    JSON.stringify(packageJson.scripts),
    /expo run:|expo prebuild|gradle|powershell/i,
  );
});

test("QR parsing accepts clinic payload variants with no patient-number length limit", () => {
  const login = read("app/(auth)/login.tsx");
  const parser = read("src/lib/patient-code.ts");
  const development = read("src/config/development.ts");
  const { extractPatientCode } = loadTsModule("src/lib/patient-code.ts");

  assert.equal(extractPatientCode("PT-123456"), "PT-123456");
  assert.equal(extractPatientCode("PT-1000000"), "PT-1000000");
  assert.equal(
    extractPatientCode("9".repeat(2_000)),
    `PT-${"9".repeat(2_000)}`,
  );
  assert.equal(extractPatientCode("١٢٣٤٥٦٧٨٩٠"), "PT-1234567890");
  assert.equal(extractPatientCode("pt‑۱۲۳۴۵۶۷"), "PT-1234567");
  assert.equal(
    extractPatientCode("ma3nclinic://patient?patientCode=PT-7000001"),
    "PT-7000001",
  );
  assert.equal(
    extractPatientCode('{"patient_number":"8000001"}'),
    "PT-8000001",
  );
  assert.equal(extractPatientCode("Patient record: PT-9000001"), "PT-9000001");
  assert.equal(extractPatientCode("PATIENT-123"), null);
  assert.equal(extractPatientCode("PT-"), null);

  assert.doesNotMatch(login, /maxLength=/);
  assert.doesNotMatch(parser, /\{\d+,?\d*\}/);
  assert.match(login, /result\.raw/);
  assert.match(login, /onMountError/);
  assert.match(login, /restartCamera/);
  assert.match(login, /developmentToolsEnabled/);
  assert.doesNotMatch(login, /manualCode/);
  assert.doesNotMatch(login, /loginWithPatientCode/);
  assert.match(login, /scanQr/);
  assert.match(development, /__DEV__ && !env\.isProduction/);
});

test("auth routes are auto-discovered without stale Stack screen declarations", () => {
  const layout = read("app/(auth)/_layout.tsx");
  assert.match(layout, /<Stack screenOptions=/);
  assert.doesNotMatch(layout, /<Stack\.Screen/);
});

test("the API request inspector is development-only and protects sensitive values", () => {
  const client = read("src/api/client.ts");
  const debugStore = read("src/store/api-debug.ts");
  const screen = read("app/developer/api-requests.tsx");
  assert.match(client, /beginApiRequest/);
  assert.match(client, /finishApiRequest/);
  assert.match(debugStore, /developmentToolsEnabled/);
  assert.match(debugStore, /authorization\|token\|secret\|password/);
  assert.match(debugStore, /<redacted>/);
  assert.match(screen, /if \(!developmentToolsEnabled\)/);
  assert.match(screen, /<Redirect/);
  assert.match(screen, /env\.apiUrl/);
  assert.match(client, /\[API\] Base URL:/);
});

test("all application data uses the real API transport", () => {
  const config = read("app.config.ts");
  const env = read("src/config/env.ts");
  const client = read("src/api/client.ts");
  const endpoints = read("src/api/endpoints.ts");
  const dotEnv = Object.fromEntries(
    read(".env")
      .split("\n")
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const separator = line.indexOf("=");
        return [line.slice(0, separator), line.slice(separator + 1)];
      }),
  );
  assert.equal(existsSync(new URL("../src/demo", import.meta.url)), false);
  assert.doesNotMatch(
    `${config}\n${env}\n${client}`,
    /EXPO_PUBLIC_DATA_MODE|isDemo|demoTransport/,
  );
  assert.match(config, /process\.env\.EXPO_PUBLIC_API_URL/);
  assert.match(env, /process\.env\.EXPO_PUBLIC_API_URL/);
  assert.doesNotMatch(config, /extra:\s*\{[\s\S]*apiUrl:/);
  assert.doesNotMatch(env, /Constants\.expoConfig|extra\?\.apiUrl/);
  assert.doesNotMatch(`${config}\n${env}`, /api-contract|patientApiContract/);
  assert.doesNotMatch(endpoints, /api\/patient\/v1|EXPO_PUBLIC_API/);
  assert.equal(
    existsSync(new URL("../api-contract.json", import.meta.url)),
    false,
  );
  assert.equal(
    dotEnv.EXPO_PUBLIC_API_URL,
    "https://196.218.246.250:2029/ClinicaV2_BE/api/patient/v1",
  );
  assert.equal(
    dotEnv.EXPO_PUBLIC_API_CERT_SHA1,
    "4634DC6EB3A73CD2024935D9FC4EFA26DE08A488",
  );
  assert.equal(
    dotEnv.EXPO_PUBLIC_API_SSL_PUBLIC_KEY_HASHES,
    "0U/G8eSvQM7zx3DB4mNXV0ll/MkylGPI6nUox0ciWBA=",
  );
  assert.equal("EXPO_PUBLIC_API_PREFIX" in dotEnv, false);
  for (const key of [
    "EXPO_PUBLIC_EAS_PROJECT_ID",
    "EXPO_PUBLIC_SENTRY_DSN",
    "SENTRY_ORG",
    "SENTRY_PROJECT",
    "SENTRY_AUTH_TOKEN",
    "GOOGLE_SERVICES_JSON",
    "GOOGLE_SERVICES_PLIST",
  ]) {
    assert.equal(key in dotEnv, true, `Missing .env key: ${key}`);
  }
  assert.equal(existsSync(new URL("../.env", import.meta.url)), true);
  assert.equal(existsSync(new URL("../.env.example", import.meta.url)), true);
  assert.equal(
    existsSync(new URL("../src/api/services.ts", import.meta.url)),
    false,
  );
  for (const name of [
    "auth",
    "booking",
    "catalog",
    "emr",
    "notifications",
    "profile",
    "results",
  ]) {
    assert.equal(
      existsSync(new URL(`../src/api/services/${name}.ts`, import.meta.url)),
      true,
      `Missing ${name} API service`,
    );
  }
});

test("the Android native client pins the configured Clinica host and certificate", () => {
  const config = read("app.config.ts");
  const easIgnore = read(".easignore");
  const pluginPath = new URL(
    "../plugins/withClinicaPinnedSsl.js",
    import.meta.url,
  );
  const plugin = require(fileURLToPath(pluginPath));
  const {
    createKotlinSource,
    injectInstallCall,
    normalizeFingerprint,
    validateOptions,
  } = plugin._internal;

  assert.match(config, /process\.env\.EXPO_PUBLIC_API_CERT_SHA1/);
  assert.match(config, /\.\/plugins\/withClinicaPinnedSsl/);
  assert.match(config, /host: parsedApiUrl\.hostname/);
  assert.match(config, /networkInspector: false/);
  assert.equal(normalizeFingerprint("B1:34-D5 33"), "B134D533");
  assert.deepEqual(
    validateOptions({
      host: "196.218.246.250",
      certificateSha1: "4634DC6EB3A73CD2024935D9FC4EFA26DE08A488",
    }),
    {
      host: "196.218.246.250",
      certificateSha1: "4634DC6EB3A73CD2024935D9FC4EFA26DE08A488",
    },
  );
  assert.throws(
    () =>
      validateOptions({
        host: "203.0.113.10",
        certificateSha1: "invalid",
      }),
    /40 hexadecimal characters/,
  );

  const kotlin = createKotlinSource(
    "com.ma3n.clinic",
    "196.218.246.250",
    "4634DC6EB3A73CD2024935D9FC4EFA26DE08A488",
  );
  assert.match(kotlin, /object ClinicaPinnedSsl/);
  assert.match(kotlin, /API_HOST = "196\.218\.246\.250"/);
  assert.match(kotlin, /sessionHasPinnedCertificate\(session\)/);
  assert.match(kotlin, /matchesPinnedCertificate\(chain\.first\(\)\)/);
  assert.match(kotlin, /\.firstOrNull\(\)/);
  assert.match(kotlin, /defaultHostnameVerifier\.verify\(hostname, session\)/);
  assert.doesNotMatch(kotlin, /hostname\.equals\(API_HOST[^\n]+\|\|/);

  const mainApplication = injectInstallCall(
    "override fun onCreate() {\n    super.onCreate()\n  }",
    "kotlin",
  );
  assert.equal(
    mainApplication.match(/ClinicaPinnedSsl\.install\(\)/g)?.length,
    1,
  );
  assert.equal(injectInstallCall(mainApplication, "kotlin"), mainApplication);

  const easIgnoreEntries = easIgnore
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  assert.equal(easIgnoreEntries.includes(".env"), false);
  assert.equal(easIgnoreEntries.includes("android/"), true);
  assert.equal(easIgnoreEntries.includes("ios/"), true);
});

test("auth, booking, EMR, and uploads follow the current quick-reference semantics", () => {
  const services = readServices();
  const client = read("src/api/client.ts");
  const reservations = read("app/(tabs)/reservations.tsx");
  const errors = read("src/api/errors.ts");
  assert.doesNotMatch(`${services}\n${client}`, /patientId/);
  assert.match(services, /list: \(scope: "upcoming" \| "past"/);
  assert.doesNotMatch(services, /"cancelled"/);
  assert.doesNotMatch(reservations, /value: "cancelled"/);
  assert.match(services, /deviceId: await getOrCreateDeviceId\(\)/);
  assert.match(services, /\.\.\.deviceMetadata/);
  assert.match(services, /result\.unbound !== true/);
  assert.match(errors, /PATIENT_ID_NOT_ALLOWED/);
  assert.match(client, /error\.response\?\.status === 401/);
  assert.match(client, /_sessionRetried/);
});

test("the API client sends contract headers and protects authless endpoints", () => {
  const client = read("src/api/client.ts");
  assert.match(client, /X-Device-Id/);
  assert.match(client, /Accept-Language/);
  assert.match(client, /X-App-Version/);
  assert.match(client, /X-Platform/);
  assert.match(client, /authlessRequest/);
  assert.match(client, /!isAuthlessEndpoint\(config\.url\)/);
  assert.match(client, /x-min-app-version/);
});

test("notification actions handle failures and reviewed results route safely", () => {
  const screen = read("app/notifications.tsx");
  const navigation = read("src/lib/notificationNavigation.ts");
  assert.match(screen, /feedback\.error/);
  assert.match(screen, /apiMessage/);
  assert.match(screen, /catch \(error\)/);
  assert.match(navigation, /result_reviewed/);
  assert.match(navigation, /\(tabs\)\/emr/);
});

test("Expo Go skips native FCM and APNs token registration", () => {
  const push = read("src/lib/push.ts");
  assert.match(push, /ExecutionEnvironment\.StoreClient/);
  assert.match(push, /if \(isExpoGo\) return null/);
  assert.doesNotMatch(
    push,
    /import \* as Notifications from 'expo-notifications'/,
  );
  assert.doesNotMatch(push, /if \(isExpoGo\) return true/);
  assert.match(push, /requiresDevelopmentBuild: true/);
});

test("real push has a development build and registers a native provider token", () => {
  const packageJson = JSON.parse(read("package.json"));
  const eas = read("eas.json");
  const push = read("src/lib/push.ts");
  assert.ok(packageJson.dependencies["expo-dev-client"]);
  assert.ok(packageJson.scripts["build:development:android"]);
  assert.ok(packageJson.scripts["build:development:ios"]);
  assert.match(eas, /"developmentClient": true/);
  assert.match(push, /getDevicePushTokenAsync/);
  assert.match(push, /notificationService\.registerToken/);
  assert.match(push, /registration\.registered !== true/);
});

test("result upload lets React Native create the multipart boundary and waits for server confirmation", () => {
  const services = readServices();
  const upload = read("app/upload-result.tsx");
  const uploadBlock = read("src/api/services/results.ts");
  assert.doesNotMatch(uploadBlock, /Content-Type/);
  assert.match(uploadBlock, /Math\.min\(0\.95/);
  assert.match(uploadBlock, /http\.post<RequestResult>/);
  assert.doesNotMatch(services, /postCreated/);
  assert.match(upload, /created\.medicalRequestId !== requestId/);
  assert.match(upload, /setProgress\(1\)/);
});

test("booking availability range respects the 60-day clinic API limit", () => {
  const format = read("src/lib/format.ts");
  const slot = read("app/booking/slot.tsx");
  const catalog = read("src/api/services/catalog.ts");
  const clinicTime = read("src/lib/clinicTime.ts");
  const bookingDays = read("src/lib/bookingDays.ts");
  const client = read("src/api/client.ts");
  assert.match(format, /localCalendarDate/);
  assert.match(format, /parseCalendarDate/);
  assert.match(format, /parseApiDate/);
  assert.match(format, /bookingAnchorDate/);
  assert.match(clinicTime, /Africa\/Cairo/);
  assert.match(clinicTime, /syncClinicDateFromHttpDate/);
  assert.match(client, /syncClinicDateFromHttpDate/);
  assert.match(format, /AVAILABILITY_QUERY_DAYS = 30/);
  assert.match(format, /BOOKING_MAX_RANGE_DAYS = 60/);
  assert.match(format, /bookingAvailabilityRange/);
  assert.doesNotMatch(format, /toISOString\(\)\.slice\(0, 10\)/);
  assert.match(catalog, /availableDaysForBooking/);
  assert.match(catalog, /availableDaysFromSchedule/);
  assert.match(bookingDays, /availableDaysFromSchedule/);
  assert.match(slot, /availableDaysForBooking/);
  assert.match(slot, /branch!\.workingDays/);
  assert.match(slot, /todayClinicDate/);
  assert.match(slot, /refetchOnMount: 'always'/);
});

test("booking shows available days only and paged clinical lists always refetch", () => {
  const slot = read("app/booking/slot.tsx");
  const paged = read("src/hooks/usePagedQuery.ts");
  assert.match(
    slot,
    /day\.isWorkingDay && !day\.isFull && day\.availableSlots > 0/,
  );
  assert.match(slot, /availableDays\.slice\(page \* 10/);
  assert.match(paged, /staleTime: 0/);
  assert.match(paged, /refetchOnMount: 'always'/);
});

test("only public catalog queries are persisted and cleared on logout", () => {
  const query = read("src/lib/query.ts");
  const session = read("src/store/session.ts");
  assert.match(query, /publicCatalogKeys/);
  assert.doesNotMatch(
    query.match(/const publicCatalogKeys = new Set\(\[([\s\S]*?)\]\);/)?.[1] ??
      "",
    /profile|emr|reservation|notification|result/,
  );
  assert.match(session, /clearPersistedCatalog/);
});

test("medical report WebView removes active and remote content", () => {
  const report = read("app/emr/report/[id].tsx");
  assert.match(report, /sanitizeReportHtml/);
  assert.match(report, /script\|style\|iframe\|object\|embed/);
  assert.match(report, /data:image/);
  assert.match(report, /javaScriptEnabled=\{false\}/);
});

test("interactive components avoid NativeWind className on Pressable", () => {
  const ui = read("src/components/ui.tsx");
  const tabBar = read("src/components/BottomTabBar.tsx");
  assert.doesNotMatch(ui, /<Pressable[^>]*className=/);
  assert.doesNotMatch(tabBar, /<Pressable[^>]*className=/);
  assert.match(ui, /StyleSheet\.create/);
  assert.match(ui, /containerStyle/);
});

test("production requires the complete patient API URL directly from .env", () => {
  const config = read("app.config.ts");
  const env = read("src/config/env.ts");
  assert.match(config, /Production builds require a valid HTTPS API origin/);
  assert.match(config, /must be the full patient API base ending with/);
  assert.match(env, /must be the full patient API base ending with/);
  assert.match(env, /production build requires a valid HTTPS API URL/i);
  assert.doesNotMatch(`${config}\n${env}`, /dev-api\.clinica\.com/i);
});
