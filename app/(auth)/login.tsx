import { Ionicons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { ApiError, errorCodes } from "@/api/errors";
import { authService } from "@/api/services";
import { FormField, PrimaryButton, Screen, Surface } from "@/components/ui";
import { developmentToolsEnabled } from "@/config/development";
import { useI18n } from "@/i18n";
import { extractPatientCode } from "@/lib/patient-code";
import { useSessionStore } from "@/store/session";

export default function LoginScreen() {
  const { t } = useI18n();
  const isFocused = useIsFocused();
  const setSession = useSessionStore((state) => state.setSession);
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);
  const [loginMode, setLoginMode] = useState<"qr" | "code">("qr");
  const [manualCode, setManualCode] = useState("");
  const scannedRef = useRef(false);
  const permissionAttemptedRef = useRef(false);
  const invalidResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const askForCameraPermission = useCallback(async () => {
    permissionAttemptedRef.current = true;
    setCameraError(null);
    try {
      await requestPermission();
    } catch {
      setCameraError(t("cameraStartFailed"));
    }
  }, [requestPermission, t]);

  const restartCamera = useCallback(() => {
    if (invalidResetTimerRef.current)
      clearTimeout(invalidResetTimerRef.current);
    invalidResetTimerRef.current = null;
    scannedRef.current = false;
    setError(null);
    setCameraError(null);
    setCameraReady(false);
    setTorch(false);
    setCameraKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (loginMode !== "qr") return;
    if (!permission) return;
    if (
      !permission.granted &&
      permission.canAskAgain &&
      !permissionAttemptedRef.current
    ) {
      void askForCameraPermission();
    }
  }, [askForCameraPermission, loginMode, permission]);

  useEffect(() => {
    if (!isFocused) {
      setCameraReady(false);
      scannedRef.current = false;
      setTorch(false);
    }
  }, [isFocused]);

  useEffect(
    () => () => {
      if (invalidResetTimerRef.current)
        clearTimeout(invalidResetTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = setInterval(
      () => setRetrySeconds((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearInterval(timer);
  }, [retrySeconds]);

  const bind = useCallback(
    async (code: string) => {
      if (busy || retrySeconds > 0) return;
      setBusy(true);
      setError(null);
      try {
        const session = await authService.bind(code);
        await setSession(session, true);
        router.replace("/identity-confirm");
      } catch (caught) {
        const apiError = caught instanceof ApiError ? caught : null;
        if (apiError?.code === errorCodes.deviceAlreadyBound) {
          try {
            const session = await authService.open();
            if (session) {
              await setSession(session, true);
              router.replace("/identity-confirm");
              return;
            }
          } catch {
            // Fall through to the actionable message below.
          }
        }
        if (apiError?.code === errorCodes.tooManyAttempts) {
          setRetrySeconds(apiError.retryAfter ?? 60);
        }
        setError(apiError?.message ?? t("error"));
        scannedRef.current = false;
      } finally {
        setBusy(false);
      }
    },
    [busy, retrySeconds, setSession, t],
  );

  const onBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (!cameraReady || scannedRef.current || busy || retrySeconds > 0)
        return;
      const code =
        extractPatientCode(result.data ?? "") ??
        extractPatientCode(result.raw ?? "");
      if (!code) {
        scannedRef.current = true;
        setError(t("invalidMedicalCode"));
        if (invalidResetTimerRef.current)
          clearTimeout(invalidResetTimerRef.current);
        invalidResetTimerRef.current = setTimeout(() => {
          scannedRef.current = false;
          invalidResetTimerRef.current = null;
        }, 1500);
        return;
      }
      scannedRef.current = true;
      void bind(code);
    },
    [bind, busy, cameraReady, retrySeconds, t],
  );

  const cameraActive = Boolean(
    permission?.granted &&
    isFocused &&
    loginMode === "qr" &&
    !busy &&
    !cameraError,
  );

  const loginWithPatientCode = () => {
    const patientCode = extractPatientCode(manualCode);
    if (!patientCode) {
      setError(t("invalidMedicalCode"));
      return;
    }
    void bind(patientCode);
  };

  return (
    <Screen contentClassName="min-h-full justify-between">
      <View>
        <View className="z-10 flex-row items-center justify-between py-3">
          <View className="flex-row items-center gap-2">
            <Image
              source={require("../../assets/images/logo.png")}
              className="h-14 w-14"
              resizeMode="contain"
            />
            <View>
              <Text className="font-alexandria-bold text-[15px] text-ink-primary">
                {t("appName")}
              </Text>
              <Text className="font-alexandria text-[12px] text-ink-secondary">
                {t("patientPortal")}
              </Text>
            </View>
          </View>
          <View className="rounded-full border border-brand-100 bg-brand-50 px-3 py-2">
            <Text className="font-alexandria-semibold text-[12px] text-accent">
              {t("login")}
            </Text>
          </View>
        </View>

        <Text className="mt-5 font-alexandria-bold text-[27px] leading-10 text-ink-primary">
          {t("scanTitle")}
        </Text>
        <Text className="mt-2 max-w-[330px] font-alexandria text-[12px] leading-6 text-ink-secondary">
          {t("scanBody")}
        </Text>

        {developmentToolsEnabled ? (
          <View className="mt-5 flex-row rounded-[18px] border border-line bg-surface p-1.5">
            {[
              {
                value: "qr" as const,
                label: t("scanQr"),
                icon: "qr-code-outline" as const,
              },
              {
                value: "code" as const,
                label: t("patientCode"),
                icon: "keypad-outline" as const,
              },
            ].map((item) => {
              const selected = loginMode === item.value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-2 rounded-[14px] ${
                    selected ? "bg-brand-600" : "bg-transparent"
                  }`}
                  onPress={() => {
                    setLoginMode(item.value);
                    restartCamera();
                  }}
                >
                  <Ionicons
                    name={item.icon}
                    size={18}
                    color={selected ? "#FFFFFF" : "#2D7EC5"}
                  />
                  <Text
                    className={`font-alexandria-semibold text-[11px] ${
                      selected ? "text-white" : "text-ink-secondary"
                    }`}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {developmentToolsEnabled && loginMode === "code" ? (
          <Surface className="mt-5 min-h-[300px] justify-between overflow-hidden border-brand-200 p-5">
            <View className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-brand-50" />
            <View className="relative">
              <View className="mb-5 h-14 w-14 items-center justify-center rounded-[20px] bg-brand-900">
                <Ionicons name="terminal-outline" size={27} color="#7DE0FF" />
              </View>
              <Text className="font-alexandria-bold text-[18px] text-ink-primary">
                {t("patientCodeLogin")}
              </Text>
              <Text className="mt-2 font-alexandria text-[11px] leading-5 text-ink-secondary">
                {t("devLoginHint")}
              </Text>
              <View className="mt-5">
                <FormField
                  label={t("patientCode")}
                  value={manualCode}
                  onChangeText={(value) =>
                    setManualCode(value.toUpperCase().replace(/\s/g, ""))
                  }
                  placeholder={t("patientCodePlaceholder")}
                  icon="keypad-outline"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  textContentType="none"
                  onSubmitEditing={loginWithPatientCode}
                />
              </View>
            </View>
            <PrimaryButton
              title={t("loginWithPatientCode")}
              icon="log-in-outline"
              loading={busy}
              disabled={retrySeconds > 0}
              onPress={loginWithPatientCode}
            />
          </Surface>
        ) : (
          <View
            className="mt-6 h-[390px] overflow-hidden rounded-[30px] border border-brand-200 bg-brand-950"
            style={{
              shadowColor: "#163E68",
              shadowOffset: { width: 0, height: 16 },
              shadowOpacity: 0.15,
              shadowRadius: 30,
              elevation: 10,
            }}
          >
            {!permission ? (
              <View style={styles.centered}>
                <ActivityIndicator color="#FFFFFF" size="large" />
                <Text className="mt-3 font-alexandria text-[12px] text-white">
                  {t("loading")}
                </Text>
              </View>
            ) : permission.granted ? (
              cameraError ? (
                <View style={styles.centered} className="gap-4 px-8">
                  <View className="h-16 w-16 items-center justify-center rounded-full bg-red-50">
                    <Ionicons name="camera-outline" size={31} color="#E25568" />
                  </View>
                  <Text className="text-center font-alexandria-medium text-[12px] leading-6 text-white">
                    {cameraError}
                  </Text>
                  <PrimaryButton
                    title={t("restartCamera")}
                    variant="outline"
                    onPress={restartCamera}
                  />
                </View>
              ) : cameraActive ? (
                <CameraView
                  key={`login-camera-${cameraKey}`}
                  style={StyleSheet.absoluteFillObject}
                  facing="back"
                  mode="picture"
                  mute
                  active={cameraActive}
                  enableTorch={torch}
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={cameraReady ? onBarcodeScanned : undefined}
                  onCameraReady={() => {
                    setCameraError(null);
                    setCameraReady(true);
                  }}
                  onMountError={(event) => {
                    setCameraReady(false);
                    setCameraError(event.message || t("cameraStartFailed"));
                  }}
                />
              ) : (
                <View style={styles.centered}>
                  <ActivityIndicator color="#FFFFFF" size="large" />
                </View>
              )
            ) : (
              <View style={styles.centered} className="gap-4 px-8">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-surface/10">
                  <Ionicons name="camera-outline" size={32} color="#FFFFFF" />
                </View>
                <Text className="text-center font-alexandria-medium text-[13px] leading-6 text-white">
                  {t("cameraPermission")}
                </Text>
                {!permission.canAskAgain ? (
                  <PrimaryButton
                    title={t("openSettings")}
                    variant="outline"
                    onPress={() => void Linking.openSettings()}
                  />
                ) : (
                  <PrimaryButton
                    title={t("continue")}
                    onPress={() => void askForCameraPermission()}
                  />
                )}
              </View>
            )}

            {permission?.granted && cameraReady && !cameraError ? (
              <View pointerEvents="none" style={styles.overlay}>
                <View className="h-[218px] w-[218px] rounded-[28px] border-2 border-white">
                  <View className="absolute left-8 right-8 top-1/2 h-0.5 bg-clinical-500" />
                </View>
              </View>
            ) : null}

            {permission?.granted && cameraReady && !cameraError ? (
              <Pressable
                className={`absolute bottom-5 right-5 h-12 w-12 items-center justify-center rounded-full border ${torch ? "border-amber-300 bg-amber-50" : "border-white/30 bg-surface"}`}
                onPress={() => setTorch((value) => !value)}
                accessibilityRole="button"
                accessibilityLabel={t("flash")}
              >
                <Ionicons
                  name={torch ? "flash" : "flash-outline"}
                  size={22}
                  color={torch ? "#E98A19" : "#163E68"}
                />
              </Pressable>
            ) : null}

            {busy ? (
              <View style={[StyleSheet.absoluteFillObject, styles.busy]}>
                <View className="h-16 w-16 items-center justify-center rounded-full bg-surface">
                  <Ionicons name="sync" size={30} color="#2D7EC5" />
                </View>
                <Text className="mt-4 font-alexandria-semibold text-[13px] text-white">
                  {t("connectingMedicalFile")}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {error ? (
          <Surface className="mt-4 border-red-100 bg-red-50">
            <View className="flex-row items-start gap-3">
              <Ionicons name="alert-circle-outline" size={22} color="#D6455D" />
              <View className="flex-1">
                <Text className="font-alexandria-medium text-[12px] leading-5 text-danger">
                  {error}
                </Text>
                {retrySeconds > 0 ? (
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                    {t("retryAfter", { count: retrySeconds })}
                  </Text>
                ) : null}
              </View>
            </View>
          </Surface>
        ) : null}
      </View>

      <View className="mt-6 flex-row items-center justify-center gap-2 pb-2">
        <Ionicons name="shield-checkmark-outline" size={17} color="#22A68A" />
        <Text className="font-alexandria text-[12px] text-ink-secondary">
          {t("encryptedConnection")}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  busy: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(6, 49, 91, 0.8)",
  },
});
