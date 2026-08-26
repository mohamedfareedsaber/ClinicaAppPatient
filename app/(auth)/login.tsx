import { useIsFocused } from "@react-navigation/native";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError, errorCodes } from "@/api/errors";
import { authService } from "@/api/services";
import { AppIcon } from "@/components/AppIcon";
import { useAppFeedback } from "@/components/AppFeedback";
import { BrandMark } from "@/components/BrandLoader";
import { ConnectivityBanner } from "@/components/ui";
import { developmentToolsEnabled, doctorPortalEnabled } from "@/config/development";
import { useI18n } from "@/i18n";
import { apiMessage } from "@/lib/apiMessage";
import { extractPatientCode } from "@/lib/patient-code";
import { resetDeviceId, useSessionStore } from "@/store/session";
import { useAppTheme } from "@/theme";

function SecureOrb() {
  const [pulse] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const pulseAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1300,
          useNativeDriver: true,
        }),
      ]),
    );
    const floatAnimation = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: -5,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseAnimation.start();
    floatAnimation.start();
    return () => {
      pulseAnimation.stop();
      floatAnimation.stop();
    };
  }, [float, pulse]);

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.82, 1.32],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 0],
  });

  return (
    <Animated.View
      style={[styles.orbWrap, { transform: [{ translateY: float }] }]}
    >
      <Animated.View
        style={[
          styles.orbRing,
          { opacity: ringOpacity, transform: [{ scale: ringScale }] },
        ]}
      />
      <View style={styles.orbGlow} />
      <LinearGradient
        colors={["#1780B0", "#0A4A73", "#06315B"]}
        style={styles.orbCore}
      >
        <AppIcon name="shield" size={36} color="#FFFFFF" />
      </LinearGradient>
      <View style={styles.orbDotCyan} />
      <View style={styles.orbDotMint} />
    </Animated.View>
  );
}

export default function LoginScreen() {
  const { t, language } = useI18n();
  const theme = useAppTheme();
  const feedback = useAppFeedback();
  const isFocused = useIsFocused();
  const setSession = useSessionStore((state) => state.setSession);
  const setLanguage = useSessionStore((state) => state.setLanguage);
  const [permission, requestPermission] = useCameraPermissions();
  const [scannerOpen, setScannerOpen] = useState(false);
  const [torch, setTorch] = useState(false);
  const [busy, setBusy] = useState(false);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraKey, setCameraKey] = useState(0);
  const scannedRef = useRef(false);
  const permissionAttemptedRef = useRef(false);
  const invalidResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  const isArabic = language === "ar";
  const nextLanguage = isArabic ? "en" : "ar";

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
    setCameraError(null);
    setCameraReady(false);
    setTorch(false);
    setCameraKey((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!scannerOpen) return;
    if (!permission) return;
    if (
      !permission.granted &&
      permission.canAskAgain &&
      !permissionAttemptedRef.current
    ) {
      void askForCameraPermission();
    }
  }, [askForCameraPermission, permission, scannerOpen]);

  useEffect(() => {
    if (!isFocused || !scannerOpen) {
      setCameraReady(false);
      scannedRef.current = false;
      setTorch(false);
    }
  }, [isFocused, scannerOpen]);

  useEffect(
    () => () => {
      if (invalidResetTimerRef.current)
        clearTimeout(invalidResetTimerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (retrySeconds <= 0) {
      scannedRef.current = false;
      return;
    }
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
      try {
        const session = await authService.bind(code);
        await setSession(session, true);
        setScannerOpen(false);
        router.replace("/identity-confirm");
      } catch (caught) {
        const apiError = caught instanceof ApiError ? caught : null;
        if (apiError?.code === errorCodes.deviceAlreadyBound) {
          try {
            const session = await authService.open();
            if (session) {
              await setSession(session, true);
              setScannerOpen(false);
              router.replace("/identity-confirm");
              return;
            }
          } catch {
            // Fall through to the actionable message below.
          }
        }
        if (apiError?.code === errorCodes.tooManyAttempts) {
          setRetrySeconds(apiError.retryAfter ?? 600);
          scannedRef.current = true;
          setScannerOpen(false);
        } else {
          scannedRef.current = false;
          setScannerOpen(false);
        }
        feedback.error(t("error"), apiMessage(caught, t));
      } finally {
        setBusy(false);
      }
    },
    [busy, feedback, retrySeconds, setSession, t],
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
        feedback.error(t("error"), t("invalidMedicalCode"));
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
    [bind, busy, cameraReady, feedback, retrySeconds, t],
  );

  const openScanner = async () => {
    if (busy || retrySeconds > 0) return;
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        feedback.error(t("error"), t("cameraPermission"));
        return;
      }
    }
    permissionAttemptedRef.current = false;
    scannedRef.current = false;
    setScannerOpen(true);
    restartCamera();
  };

  const clearRateLimitLock = async () => {
    if (!developmentToolsEnabled || busy) return;
    setBusy(true);
    try {
      await resetDeviceId();
      setRetrySeconds(0);
      scannedRef.current = false;
      feedback.success(t("resetDeviceIdentityDone"));
    } finally {
      setBusy(false);
    }
  };

  const cameraActive = Boolean(
    permission?.granted &&
      isFocused &&
      scannerOpen &&
      !busy &&
      !cameraError,
  );

  return (
    <View className="flex-1 bg-canvas">
      <LinearGradient
        colors={
          theme.dark
            ? ["#03101C", "#06315B", "#042445"]
            : ["#E8F3FC", "#F4F8FB", "#EEF6FF"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View
        pointerEvents="none"
        className={`absolute -right-28 -top-20 h-72 w-72 rounded-full ${
          theme.dark ? "bg-brand-600/20" : "bg-brand-100/80"
        }`}
      />
      <View
        pointerEvents="none"
        className={`absolute -left-24 top-52 h-60 w-60 rounded-full ${
          theme.dark ? "bg-brand-400/10" : "bg-clinical-100/70"
        }`}
      />

      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <ConnectivityBanner />
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
            <View className="mx-auto w-full max-w-[520px] flex-1">
              <View className="flex-row items-center justify-between py-3">
                <View className="flex-row items-center gap-3">
                  <BrandMark size={48} radius={16} />
                  <View>
                    <Text className="font-alexandria-bold text-[18px] text-ink-primary">
                      {t("appName")}
                    </Text>
                    <Text className="font-alexandria text-[10px] text-ink-secondary">
                      {t("patientPortal")}
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("language")}
                  onPress={() => void setLanguage(nextLanguage)}>
                  <View className="h-11 min-w-[44px] flex-row items-center gap-1.5 rounded-xl border border-line bg-surface/80 px-3">
                    <AppIcon name="languages" size={16} />
                    <Text className="font-alexandria-semibold text-[11px] text-ink-primary">
                      {isArabic ? "EN" : t("arabic")}
                    </Text>
                  </View>
                </Pressable>
              </View>

              <View className="items-center pb-6 pt-4">
                <SecureOrb />
                <Text className="mt-2 text-center font-alexandria-bold text-[27px] leading-9 text-ink-primary">
                  {t("scanTitle")}
                </Text>
                <Text className="mt-2 max-w-[390px] text-center font-alexandria text-[13px] leading-5 text-ink-secondary">
                  {t("scanBody")}
                </Text>
              </View>

              <View
                className="rounded-[26px] border p-5"
                style={{
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.line,
                  shadowColor: theme.dark ? "#000000" : "#163E68",
                  shadowOffset: { width: 0, height: 18 },
                  shadowOpacity: theme.dark ? 0.45 : 0.12,
                  shadowRadius: 34,
                  elevation: 9,
                }}
              >
                <Text className="font-alexandria-bold text-[18px] text-ink-primary">
                  {t("connectThisPhone")}
                </Text>
                <Text className="mt-1 font-alexandria text-[12px] leading-5 text-ink-secondary">
                  {t("scanQrHint")}
                </Text>

                {retrySeconds > 0 ? (
                  <View className="mt-4 rounded-2xl border border-warning-100 bg-warning-50 p-3">
                    <Text className="font-alexandria text-[12px] leading-5 text-ink-secondary">
                      {t("retryAfter", { count: retrySeconds })}
                    </Text>
                  </View>
                ) : null}

                {developmentToolsEnabled && retrySeconds > 0 ? (
                  <Pressable
                    disabled={busy}
                    onPress={() => void clearRateLimitLock()}>
                    <View className="mt-3 min-h-[44px] flex-row items-center justify-center gap-2 rounded-2xl border border-line">
                      <AppIcon name="refresh" size={16} color={theme.colors.muted} />
                      <Text className="font-alexandria-semibold text-[12px] text-ink-secondary">
                        {t("resetDeviceIdentity")}
                      </Text>
                    </View>
                  </Pressable>
                ) : null}

                <Pressable
                  disabled={busy || retrySeconds > 0}
                  onPress={() => void openScanner()}
                  style={{
                    marginTop: 20,
                    shadowColor: "#06315B",
                    shadowOffset: { width: 0, height: 8 },
                    shadowOpacity: retrySeconds > 0 ? 0 : 0.25,
                    shadowRadius: 18,
                    elevation: retrySeconds > 0 ? 0 : 5,
                  }}>
                  <View className="h-14 overflow-hidden rounded-2xl">
                    <LinearGradient
                    colors={
                      retrySeconds > 0
                        ? [theme.colors.line, theme.colors.muted]
                        : ["#1780B0", "#06315B"]
                    }
                    style={styles.scanButtonFill}
                  >
                    {busy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <>
                        <AppIcon name="qr" size={20} color="#FFFFFF" />
                        <Text className="font-alexandria-semibold text-[14px] text-white">
                          {t("scanQr")}
                        </Text>
                      </>
                    )}
                  </LinearGradient>
                  </View>
                </Pressable>
              </View>

              {doctorPortalEnabled ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("doctorPortalLink")}
                  onPress={() => router.push("/(auth)/doctor-login")}>
                  <View className="mt-4 min-h-[48px] flex-row items-center justify-center gap-2 rounded-2xl border border-brand-200 bg-brand-50 px-4">
                    <AppIcon name="user" size={18} color={theme.colors.brand} />
                    <Text className="font-alexandria-semibold text-[13px] text-brand">
                      {t("doctorPortalLink")}
                    </Text>
                  </View>
                </Pressable>
              ) : null}

              <View className="mt-5 items-center">
                <View className="flex-row items-center gap-2">
                  <AppIcon name="lock" size={13} color={theme.colors.muted} />
                  <Text className="font-alexandria text-[10px] text-ink-muted">
                    {t("encryptedConnection")}
                  </Text>
                </View>
              </View>
            </View>
          </ScrollView>
      </SafeAreaView>

      <Modal
        visible={scannerOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setScannerOpen(false)}
      >
        <View className="flex-1 bg-black">
          {permission?.granted && !cameraError && cameraActive ? (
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
            <View className="flex-1 items-center justify-center gap-4 px-8">
              {cameraError ? (
                <>
                  <Text className="text-center font-alexandria-medium text-[13px] text-white">
                    {cameraError}
                  </Text>
                  <Pressable onPress={restartCamera}>
                    <View className="h-12 min-w-[160px] items-center justify-center rounded-2xl border border-white/20 px-5">
                      <Text className="font-alexandria-semibold text-[13px] text-white">
                        {t("restartCamera")}
                      </Text>
                    </View>
                  </Pressable>
                </>
              ) : permission && !permission.granted ? (
                <>
                  <Text className="text-center font-alexandria-medium text-[13px] text-white">
                    {t("cameraPermission")}
                  </Text>
                  <Pressable
                    onPress={() =>
                      permission.canAskAgain
                        ? void askForCameraPermission()
                        : void Linking.openSettings()
                    }>
                    <View className="h-12 min-w-[160px] items-center justify-center rounded-2xl bg-brand-600 px-5">
                      <Text className="font-alexandria-semibold text-[13px] text-white">
                        {permission.canAskAgain
                          ? t("continue")
                          : t("openSettings")}
                      </Text>
                    </View>
                  </Pressable>
                </>
              ) : (
                <ActivityIndicator color="#FFFFFF" size="large" />
              )}
            </View>
          )}

          <LinearGradient
            colors={["rgba(0,0,0,0.75)", "transparent"]}
            style={styles.scannerScrim}
          />

          <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
            <View className="flex-row items-center justify-between px-5 py-3">
              <View>
                <Text className="font-alexandria-bold text-[20px] text-white">
                  {t("scanQr")}
                </Text>
                <Text className="mt-1 font-alexandria text-[12px] text-white/70">
                  {t("scannerHint")}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("closeScanner")}
                onPress={() => setScannerOpen(false)}>
                <View className="h-11 w-11 items-center justify-center rounded-full bg-black/45">
                  <AppIcon name="close" size={22} color="#FFFFFF" />
                </View>
              </Pressable>
            </View>

            {permission?.granted && cameraReady && !cameraError ? (
              <View className="flex-1 items-center justify-center px-8">
                <View className="h-72 w-72 rounded-[34px] border-2 border-white/90">
                  <View className="absolute -left-1 -top-1 h-12 w-12 rounded-tl-[28px] border-l-4 border-t-4 border-brand-400" />
                  <View className="absolute -right-1 -top-1 h-12 w-12 rounded-tr-[28px] border-r-4 border-t-4 border-brand-400" />
                  <View className="absolute -bottom-1 -left-1 h-12 w-12 rounded-bl-[28px] border-b-4 border-l-4 border-brand-400" />
                  <View className="absolute -right-1 -bottom-1 h-12 w-12 rounded-br-[28px] border-b-4 border-r-4 border-brand-400" />
                </View>
              </View>
            ) : (
              <View className="flex-1" />
            )}

            {permission?.granted && cameraReady && !cameraError ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("flash")}
                onPress={() => setTorch((value) => !value)}
                style={{ position: "absolute", bottom: 112, right: 20 }}>
                <View
                  className={`h-11 w-11 items-center justify-center rounded-full border ${
                    torch
                      ? "border-warning-300 bg-warning-50"
                      : "border-white/30 bg-black/50"
                  }`}>
                  <AppIcon
                    name="zap"
                    size={20}
                    color={torch ? theme.colors.warning : "#FFFFFF"}
                  />
                </View>
              </Pressable>
            ) : null}

            <View className="px-5 pb-5">
              <View className="rounded-2xl bg-black/55 p-4">
                <Text className="text-center font-alexandria text-[12px] leading-5 text-white/80">
                  {t("scannerAutoClose")}
                </Text>
              </View>
            </View>
          </SafeAreaView>

          {busy ? (
            <View style={styles.busy}>
              <BrandMark size={80} radius={24} />
              <Text className="mt-4 font-alexandria-semibold text-[13px] text-white">
                {t("connectingMedicalFile")}
              </Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  orbWrap: {
    height: 128,
    width: 128,
    alignItems: "center",
    justifyContent: "center",
  },
  orbRing: {
    position: "absolute",
    height: 96,
    width: 96,
    borderRadius: 48,
    borderWidth: 1,
    borderColor: "rgba(125, 224, 255, 0.7)",
  },
  orbGlow: {
    position: "absolute",
    height: 112,
    width: 112,
    borderRadius: 56,
    backgroundColor: "rgba(11, 103, 246, 0.15)",
  },
  orbCore: {
    height: 80,
    width: 80,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  orbDotCyan: {
    position: "absolute",
    top: 16,
    right: 16,
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: "#1780B0",
  },
  orbDotMint: {
    position: "absolute",
    bottom: 16,
    left: 20,
    height: 8,
    width: 8,
    borderRadius: 4,
    backgroundColor: "#3DDC97",
  },
  scanButtonFill: {
    height: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  scannerScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 192,
  },
  busy: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.72)",
  },
});
