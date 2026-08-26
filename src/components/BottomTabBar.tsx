import * as Haptics from "expo-haptics";
import { router, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { useI18n } from "@/i18n";
import { MA3N, useAppTheme } from "@/theme";

function TabItem({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon: AppIconName;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const [progress] = useState(() => new Animated.Value(selected ? 1 : 0));

  useEffect(() => {
    const animation = Animated.spring(progress, {
      toValue: selected ? 1 : 0,
      speed: 22,
      bounciness: 4,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, selected]);

  return (
    <Pressable
      style={styles.tabItem}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
    >
      <Animated.View
        style={{
          alignItems: "center",
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -2],
              }),
            },
            {
              scale: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
          ],
        }}
      >
        <View
          style={[
            styles.iconWrap,
            selected
              ? {
                  backgroundColor: theme.dark
                    ? "rgba(75,175,212,0.28)"
                    : "rgba(232,244,250,0.95)",
                  borderWidth: 1,
                  borderColor: theme.dark
                    ? "rgba(75,175,212,0.35)"
                    : "rgba(23,128,176,0.18)",
                  shadowColor: theme.colors.brand,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.18,
                  shadowRadius: 8,
                  elevation: 2,
                }
              : styles.iconWrapIdle,
          ]}
        >
          <AppIcon
            name={icon}
            size={20}
            filled={selected}
            color={selected ? theme.colors.brand : theme.colors.iconMuted}
          />
        </View>
        <Text
          style={[
            styles.tabLabel,
            { color: selected ? theme.colors.brand : theme.colors.muted },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export function PersistentBottomNav() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { t } = useI18n();
  const theme = useAppTheme();

  const items: {
    label: string;
    icon: AppIconName;
    href: string;
    selected: boolean;
  }[] = [
    {
      label: t("home"),
      icon: "home",
      href: "/(tabs)",
      selected: pathname === "/" || pathname === "/index",
    },
    {
      label: t("reservations"),
      icon: "calendar",
      href: "/(tabs)/reservations",
      selected:
        pathname.startsWith("/reservations") || pathname.startsWith("/booking"),
    },
    {
      label: t("medicalRecord"),
      icon: "folder",
      href: "/(tabs)/emr",
      selected:
        pathname === "/emr" ||
        pathname.startsWith("/emr/") ||
        pathname.startsWith("/pending-results") ||
        pathname.startsWith("/upload-result") ||
        pathname.startsWith("/result-preview"),
    },
    {
      label: t("account"),
      icon: "user",
      href: "/(tabs)/profile",
      selected:
        pathname.startsWith("/profile") ||
        pathname.startsWith("/settings") ||
        pathname.startsWith("/developer"),
    },
  ];

  return (
    <View
      style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: theme.colors.glass,
            borderColor: theme.dark
              ? "rgba(75,175,212,0.18)"
              : "rgba(255,255,255,0.9)",
            shadowOpacity: theme.dark ? 0.4 : 0.1,
          },
        ]}
      >
        {items.map((item) => (
          <TabItem
            key={item.href}
            label={item.label}
            icon={item.icon}
            selected={item.selected}
            onPress={() => {
              void Haptics.selectionAsync();
              router.replace(item.href as never);
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: "transparent",
    paddingHorizontal: 18,
    paddingTop: 6,
  },
  dock: {
    height: 74,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 32,
    borderWidth: 1,
    paddingHorizontal: 10,
    shadowColor: MA3N.navy,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 28,
    elevation: 14,
  },
  tabItem: {
    minHeight: 56,
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    height: 40,
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
  },
  iconWrapIdle: {
    backgroundColor: "transparent",
  },
  tabLabel: {
    marginTop: 5,
    fontFamily: "AlexandriaBold",
    fontSize: 10,
  },
});
