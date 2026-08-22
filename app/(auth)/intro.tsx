import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewToken,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { ConnectivityBanner } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useSessionStore } from "@/store/session";
import { useAppTheme } from "@/theme";

const { width } = Dimensions.get("window");

const MA3N_NAVY = "#06315B";
const MA3N_BLUE = "#1780B0";

type IntroPage = {
  title: string;
  body: string;
  icon: AppIconName;
};

export default function IntroScreen() {
  const { t, rtl } = useI18n();
  const theme = useAppTheme();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<IntroPage>>(null);
  const markSeen = useSessionStore((state) => state.markOnboardingSeen);
  const logoScale = useRef(new Animated.Value(0.92)).current;
  const pages: IntroPage[] = [
    {
      title: t("introOneTitle"),
      body: t("introOneBody"),
      icon: "folder",
    },
    {
      title: t("introTwoTitle"),
      body: t("introTwoBody"),
      icon: "calendar",
    },
    {
      title: t("introThreeTitle"),
      body: t("introThreeBody"),
      icon: "upload",
    },
  ];

  useEffect(() => {
    logoScale.setValue(0.92);
    const animation = Animated.spring(logoScale, {
      toValue: 1,
      friction: 7,
      tension: 80,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, logoScale]);

  const finish = async () => {
    await markSeen();
    router.replace("/(auth)/login");
  };

  const next = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (index === pages.length - 1) {
      void finish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken<IntroPage>[] }) => {
      const nextIndex = viewableItems[0]?.index;
      if (nextIndex !== null && nextIndex !== undefined) setIndex(nextIndex);
    },
  ).current;

  const lastPage = index === pages.length - 1;

  return (
    <View style={{ flex: 1, backgroundColor: theme.dark ? "#03101C" : "#F4F8FB" }}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <LinearGradient
        colors={
          theme.dark
            ? ["#03101C", MA3N_NAVY, "#0A4A73"]
            : ["#F7FBFD", "#EAF4F9", "#D8EBF4"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orb,
          styles.orbTop,
          { backgroundColor: theme.dark ? "rgba(23,128,176,0.22)" : "rgba(23,128,176,0.14)" },
        ]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.orb,
          styles.orbBottom,
          { backgroundColor: theme.dark ? "rgba(6,49,91,0.55)" : "rgba(6,49,91,0.06)" },
        ]}
      />

      <SafeAreaView className="flex-1" edges={["top", "bottom"]}>
        <ConnectivityBanner />
        <View className="flex-row items-center justify-end px-5 pb-1 pt-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("skip")}
            onPress={() => void finish()}>
            <View
              className="min-h-11 justify-center rounded-full px-4"
              style={{ backgroundColor: theme.dark ? "rgba(255,255,255,0.08)" : "rgba(6,49,91,0.06)" }}
            >
              <Text
                className="font-alexandria-semibold text-[12px]"
                style={{ color: theme.dark ? "#D7EBF4" : MA3N_NAVY }}
              >
                {t("skip")}
              </Text>
            </View>
          </Pressable>
        </View>

        <FlatList
          ref={listRef}
          data={pages}
          horizontal
          pagingEnabled
          style={{ flex: 1 }}
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.title}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 65 }}
          renderItem={({ item, index: pageIndex }) => (
            <View style={{ width }} className="flex-1 items-center justify-center px-8">
              <Animated.View style={{ transform: [{ scale: logoScale }] }}>
                <View
                  style={[
                    styles.logoPlate,
                    {
                      shadowColor: MA3N_NAVY,
                      shadowOpacity: theme.dark ? 0.45 : 0.14,
                      borderColor: theme.dark ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.8)",
                      borderWidth: 1,
                    },
                  ]}
                >
                  <Image
                    source={require("../../assets/images/logo.png")}
                    style={styles.logo}
                    resizeMode="contain"
                    accessibilityLabel={t("appName")}
                  />
                </View>
              </Animated.View>

              <Text
                className="mt-6 font-alexandria-bold text-[20px]"
                style={{ color: theme.dark ? "#FFFFFF" : MA3N_NAVY }}
              >
                {t("appName")}
              </Text>
              <Text
                className="mt-1 font-alexandria-medium text-[12px] tracking-wide"
                style={{ color: theme.dark ? "#7EC8E6" : MA3N_BLUE }}
              >
                {t("patientPortal")}
              </Text>

              <View
                className="mt-5 flex-row items-center gap-2 rounded-full px-4 py-1.5 border"
                style={{
                  backgroundColor: theme.dark ? "rgba(23,128,176,0.22)" : "rgba(23,128,176,0.1)",
                  borderColor: theme.dark ? "rgba(126,200,230,0.3)" : "rgba(23,128,176,0.2)",
                }}
              >
                <AppIcon name={item.icon} size={14} color={theme.dark ? "#7EC8E6" : MA3N_BLUE} />
                <Text
                  className="font-alexandria-bold text-[11px]"
                  style={{ color: theme.dark ? "#7EC8E6" : MA3N_BLUE }}
                >
                  0{pageIndex + 1} / 0{pages.length}
                </Text>
              </View>

              <Text
                className="mt-6 text-center font-alexandria-bold text-[26px] leading-9"
                style={{ color: theme.dark ? "#FFFFFF" : MA3N_NAVY }}
              >
                {item.title}
              </Text>
              <Text
                className="mt-3 max-w-[340px] text-center font-alexandria text-[14px] leading-6"
                style={{ color: theme.dark ? "rgba(215,235,244,0.85)" : "#3E6480" }}
              >
                {item.body}
              </Text>
            </View>
          )}
        />

        <View className="gap-5 px-6 pb-4 pt-2">
          <View className="flex-row items-center justify-center gap-2">
            {pages.map((page, pageIndex) => (
              <View
                key={page.title}
                style={{
                  height: 8,
                  width: pageIndex === index ? 24 : 8,
                  borderRadius: 999,
                  backgroundColor:
                    pageIndex === index
                      ? theme.colors.brand
                      : theme.dark
                        ? "rgba(255,255,255,0.25)"
                        : "rgba(0,0,0,0.15)",
                }}
              />
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={lastPage ? t("start") : t("next")}
            onPress={next}
            style={{
              shadowColor: "#007AFF",
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 10,
              elevation: 4,
            }}>
            <View
              className="min-h-[52px] flex-row items-center justify-center gap-2 rounded-[16px] px-6"
              style={{ backgroundColor: theme.colors.brand }}>
              <Text className="font-alexandria-bold text-[15px] text-white">
                {lastPage ? t("start") : t("next")}
              </Text>
              <AppIcon name={rtl ? "arrowLeft" : "arrowRight"} size={19} color="#FFFFFF" />
            </View>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  orb: {
    position: "absolute",
    borderRadius: 999,
  },
  orbTop: {
    height: 280,
    width: 280,
    right: -90,
    top: -80,
  },
  orbBottom: {
    height: 240,
    width: 240,
    left: -80,
    bottom: 80,
  },
  logoPlate: {
    height: 168,
    width: 168,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 40,
    backgroundColor: "#FFFFFF",
    shadowOffset: { width: 0, height: 16 },
    shadowRadius: 28,
    elevation: 10,
  },
  logo: {
    height: 124,
    width: 124,
  },
});
