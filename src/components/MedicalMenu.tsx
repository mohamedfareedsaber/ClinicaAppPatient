import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { EmrSummary } from "@/api/types";
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { PastelStat } from "@/components/ui";
import { useI18n } from "@/i18n";
import { MA3N, glassShadow, useAppTheme } from "@/theme";

type MenuTone = "mint" | "sky" | "peach" | "mist";

function useMedicalItems(summary?: EmrSummary) {
  const { t } = useI18n();
  return [
    {
      title: t("visits"),
      icon: "stethoscope" as AppIconName,
      count: summary?.visitsCount,
      href: "/emr/visits",
      tone: "mint" as MenuTone,
    },
    {
      title: t("labs"),
      icon: "flask" as AppIconName,
      count: summary?.labRequestsCount,
      href: "/emr/requests?type=1",
      tone: "sky" as MenuTone,
    },
    {
      title: t("prescriptions"),
      icon: "pill" as AppIconName,
      count: summary?.prescriptionsCount,
      href: "/emr/prescriptions",
      tone: "peach" as MenuTone,
    },
    {
      title: t("radiology"),
      icon: "scan" as AppIconName,
      count: summary?.radRequestsCount,
      href: "/emr/requests?type=2",
      tone: "mist" as MenuTone,
    },
    {
      title: t("diagnoses"),
      icon: "shield" as AppIconName,
      href: "/emr/diagnoses",
      tone: "sky" as MenuTone,
    },
    {
      title: t("followUps"),
      icon: "calendarClock" as AppIconName,
      href: "/emr/follow-ups",
      tone: "mint" as MenuTone,
    },
    {
      title: t("instructions"),
      icon: "clipboard" as AppIconName,
      href: "/emr/instructions",
      tone: "mist" as MenuTone,
    },
    {
      title: t("reports"),
      icon: "file" as AppIconName,
      count: summary?.reportsCount,
      href: "/emr/reports",
      tone: "peach" as MenuTone,
    },
    {
      title: t("attachments"),
      icon: "attach" as AppIconName,
      count: summary?.attachmentsCount,
      href: "/emr/attachments",
      tone: "sky" as MenuTone,
    },
  ];
}

function toneColors(tone: MenuTone, dark: boolean) {
  const map = {
    mint: {
      bg: dark ? "rgba(23,128,176,0.22)" : "#E8F4FA",
      icon: dark ? "#4BAFD4" : "#1780B0",
    },
    sky: {
      bg: dark ? "rgba(43,150,196,0.2)" : "#EAF6FB",
      icon: dark ? "#4BAFD4" : MA3N.teal,
    },
    peach: {
      bg: dark ? "#4A3010" : "#FFF7EB",
      icon: dark ? "#FFB03C" : "#E69628",
    },
    mist: {
      bg: dark ? "#1A3050" : "#EEF2F8",
      icon: dark ? "#8EB4D4" : "#4A6378",
    },
  };
  return map[tone];
}

export function MedicalFeatured({ summary }: { summary?: EmrSummary }) {
  const items = useMedicalItems(summary).slice(0, 4);
  return (
    <View className="flex-row flex-wrap gap-3">
      {items.map((item) => (
        <View key={item.href} className="w-[47%] flex-grow">
          <PastelStat
            icon={item.icon}
            label={item.title}
            value={item.count ?? 0}
            tone={item.tone}
            onPress={() => router.push(item.href as never)}
          />
        </View>
      ))}
    </View>
  );
}

export function MedicalMenu({ summary }: { summary?: EmrSummary }) {
  const { rtl } = useI18n();
  const theme = useAppTheme();
  const items = useMedicalItems(summary).slice(4);

  return (
    <View
      className="overflow-hidden rounded-card border"
      style={{
        backgroundColor: theme.colors.glass,
        borderColor: theme.dark
          ? "rgba(75,175,212,0.16)"
          : "rgba(255,255,255,0.72)",
        ...glassShadow(theme.dark),
      }}
    >
      {items.map((item, index) => {
        const colors = toneColors(item.tone, theme.dark);
        return (
          <Pressable
            key={item.href}
            onPress={() => router.push(item.href as never)}
            accessibilityRole="button"
            accessibilityLabel={item.title}
          >
            <View
              className="min-h-[64px] flex-row items-center gap-3.5 px-4 py-3.5"
              style={
                index !== items.length - 1
                  ? {
                      borderBottomWidth: 1,
                      borderBottomColor: theme.dark
                        ? "rgba(75,175,212,0.1)"
                        : "rgba(220,230,238,0.55)",
                    }
                  : undefined
              }
            >
              <View
                className="h-11 w-11 items-center justify-center rounded-full"
                style={{
                  backgroundColor: colors.bg,
                  borderWidth: 1,
                  borderColor: theme.dark
                    ? "rgba(75,175,212,0.2)"
                    : "rgba(23,128,176,0.12)",
                }}
              >
                <AppIcon name={item.icon} size={18} color={colors.icon} />
              </View>
              <Text className="flex-1 font-alexandria-semibold text-[14px] text-ink-primary">
                {item.title}
              </Text>
              {item.count !== undefined ? (
                <View
                  className="min-w-7 rounded-full px-2.5 py-1"
                  style={{
                    backgroundColor: theme.dark
                      ? "rgba(32,52,70,0.9)"
                      : "rgba(240,245,249,0.95)",
                  }}
                >
                  <Text className="text-center font-alexandria-bold text-[11px] text-ink-secondary">
                    {item.count}
                  </Text>
                </View>
              ) : null}
              <AppIcon
                name={rtl ? "chevronLeft" : "chevronRight"}
                size={16}
                color={theme.colors.muted}
              />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
