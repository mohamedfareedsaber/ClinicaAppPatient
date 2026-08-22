import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { Animated, Modal, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon } from "@/components/AppIcon";
import { useI18n } from "@/i18n";
import { useAppTheme } from "@/theme";

type FeedbackTone = "success" | "error" | "warning" | "info";

type FeedbackMessage = {
  tone: FeedbackTone;
  title: string;
  message?: string;
  duration?: number;
};

type ConfirmOptions = {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type FeedbackContextValue = {
  show: (message: FeedbackMessage) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function AppFeedbackProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const confirmResolver = useRef<((value: boolean) => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const translateY = useRef(new Animated.Value(-140)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  const tones: Record<
    FeedbackTone,
    { icon: "checkCircle" | "closeCircle" | "alert" | "info"; iconColor: string; iconBg: string; border: string }
  > = {
    success: {
      icon: "checkCircle",
      iconColor: theme.colors.success,
      iconBg: theme.dark ? "#07372F" : "#EBF8F5",
      border: theme.dark ? "#0A4B44" : "#B7EDE3",
    },
    error: {
      icon: "closeCircle",
      iconColor: theme.colors.danger,
      iconBg: theme.dark ? "#421C28" : "#FFF2F4",
      border: theme.dark ? "#5E2736" : "#FFDCE1",
    },
    warning: {
      icon: "alert",
      iconColor: theme.colors.warning,
      iconBg: theme.dark ? "#3D2B14" : "#FFF8EB",
      border: theme.dark ? "#524017" : "#FFEAC5",
    },
    info: {
      icon: "info",
      iconColor: theme.colors.brand,
      iconBg: theme.dark ? "#06315B" : "#E8F4FA",
      border: theme.dark ? "#0A4A73" : "#A7D4E8",
    },
  };

  const dismiss = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -140,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => setFeedback(null));
  }, [opacity, translateY]);

  const show = useCallback(
    (message: FeedbackMessage) => {
      if (timer.current) clearTimeout(timer.current);
      setFeedback(message);
      translateY.setValue(-140);
      opacity.setValue(0);
      requestAnimationFrame(() => {
        Animated.parallel([
          Animated.spring(translateY, {
            toValue: 0,
            damping: 18,
            stiffness: 190,
            mass: 0.8,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 180,
            useNativeDriver: true,
          }),
        ]).start();
      });
      timer.current = setTimeout(
        dismiss,
        message.duration ?? (message.tone === "error" ? 5200 : 3600),
      );
    },
    [dismiss, opacity, translateY],
  );

  const confirm = useCallback((options: ConfirmOptions) => {
    if (confirmResolver.current) {
      confirmResolver.current(false);
      confirmResolver.current = null;
    }
    setConfirmState(options);
    return new Promise<boolean>((resolve) => {
      confirmResolver.current = resolve;
    });
  }, []);

  const resolveConfirm = useCallback((value: boolean) => {
    setConfirmState(null);
    const resolver = confirmResolver.current;
    confirmResolver.current = null;
    resolver?.(value);
  }, []);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      show,
      success: (title, message) => show({ tone: "success", title, message }),
      error: (title, message) => show({ tone: "error", title, message }),
      warning: (title, message) => show({ tone: "warning", title, message }),
      info: (title, message) => show({ tone: "info", title, message }),
      confirm,
    }),
    [confirm, show],
  );

  const meta = feedback ? tones[feedback.tone] : tones.info;

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {feedback ? (
        <Animated.View
          pointerEvents="box-none"
          style={{
            position: "absolute",
            top: Math.max(insets.top + 8, 16),
            left: 16,
            right: 16,
            zIndex: 9999,
            opacity,
            transform: [{ translateY }],
          }}
        >
          <View
            className="flex-row items-start rounded-[22px] border bg-surface px-4 py-4"
            style={{
              borderColor: meta.border,
              shadowColor: theme.dark ? "#000000" : "#071A33",
              shadowOffset: { width: 0, height: 12 },
              shadowOpacity: theme.dark ? 0.35 : 0.14,
              shadowRadius: 22,
              elevation: 10,
            }}
          >
            <View
              className="h-11 w-11 items-center justify-center rounded-2xl"
              style={{ backgroundColor: meta.iconBg }}
            >
              <AppIcon name={meta.icon} size={20} color={meta.iconColor} />
            </View>
            <View className="mx-3 flex-1">
              <Text className="font-alexandria-bold text-[14px] text-ink-primary">
                {feedback.title}
              </Text>
              {feedback.message ? (
                <Text className="mt-1 font-alexandria text-[12px] leading-5 text-ink-secondary">
                  {feedback.message}
                </Text>
              ) : null}
            </View>
            <Pressable accessibilityRole="button" onPress={dismiss}>
              <View className="h-8 w-8 items-center justify-center rounded-xl">
                <AppIcon name="close" size={16} color={theme.colors.iconMuted} />
              </View>
            </Pressable>
          </View>
        </Animated.View>
      ) : null}

      <Modal
        visible={Boolean(confirmState)}
        transparent
        animationType="fade"
        onRequestClose={() => resolveConfirm(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-5">
          <View className="w-full max-w-[420px] rounded-[28px] border border-line bg-surface p-5">
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-brand-50">
              <AppIcon
                name={confirmState?.destructive ? "close" : "info"}
                size={22}
                color={
                  confirmState?.destructive
                    ? theme.colors.danger
                    : theme.colors.brand
                }
              />
            </View>
            <Text className="mt-4 font-alexandria-bold text-[18px] text-ink-primary">
              {confirmState?.title || ""}
            </Text>
            {confirmState?.message ? (
              <Text className="mt-2 font-alexandria text-[13px] leading-6 text-ink-secondary">
                {confirmState.message}
              </Text>
            ) : null}
            <View className="mt-6 flex-row gap-3">
              <Pressable onPress={() => resolveConfirm(false)} style={{ flex: 1 }}>
                <View className="h-12 items-center justify-center rounded-2xl border border-line bg-muted">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-secondary">
                    {confirmState?.cancelLabel || t("dismiss")}
                  </Text>
                </View>
              </Pressable>
              <Pressable onPress={() => resolveConfirm(true)} style={{ flex: 1 }}>
                <View
                  className={`h-12 items-center justify-center rounded-2xl ${
                    confirmState?.destructive ? "bg-danger" : "bg-brand-600"
                  }`}
                >
                  <Text className="font-alexandria-semibold text-[13px] text-white">
                    {confirmState?.confirmLabel || t("continue")}
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </FeedbackContext.Provider>
  );
}

export function useAppFeedback() {
  const context = useContext(FeedbackContext);
  if (!context) {
    throw new Error("useAppFeedback must be used inside AppFeedbackProvider");
  }
  return context;
}
