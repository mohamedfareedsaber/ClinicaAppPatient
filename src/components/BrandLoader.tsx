import { useEffect, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";

import { useI18n } from "@/i18n";
import { MA3N, useAppTheme } from "@/theme";

export function BrandMark({
  size = 48,
  radius = 16,
}: {
  size?: number;
  radius?: number;
}) {
  const inner = Math.round(size * 0.72);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFFFFF",
        shadowColor: MA3N.navy,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 16,
        elevation: 5,
      }}
    >
      <Image
        source={require("../../assets/images/logo.png")}
        style={{ width: inner, height: inner }}
        resizeMode="contain"
      />
    </View>
  );
}

export function BrandLoader({
  message,
  fullscreen = true,
}: {
  message?: string;
  fullscreen?: boolean;
}) {
  const { t } = useI18n();
  const theme = useAppTheme();
  const [pulse] = useState(() => new Animated.Value(0.92));

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.92,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  return (
    <View
      style={[
        fullscreen ? styles.full : styles.inline,
        { backgroundColor: fullscreen ? theme.colors.canvas : "transparent" },
      ]}
    >
      <Animated.View
        style={[
          styles.logoWrap,
          {
            transform: [{ scale: pulse }],
            backgroundColor: "#FFFFFF",
            borderColor: "transparent",
            shadowColor: MA3N.navy,
          },
        ]}
      >
        <Image
          source={require("../../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>
      <Text
        style={[
          styles.title,
          { color: theme.colors.ink, fontFamily: "AlexandriaBold" },
        ]}
      >
        {t("appName")}
      </Text>
      <Text
        style={[
          styles.caption,
          { color: theme.colors.secondary, fontFamily: "Alexandria" },
        ]}
      >
        {message ?? t("preparingApp")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  full: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  inline: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  logoWrap: {
    height: 96,
    width: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    elevation: 8,
  },
  logo: {
    height: 64,
    width: 64,
  },
  title: {
    marginTop: 20,
    fontSize: 16,
  },
  caption: {
    marginTop: 8,
    fontSize: 12,
    textAlign: "center",
  },
});
