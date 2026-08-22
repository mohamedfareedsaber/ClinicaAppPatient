import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import type { EmrSummary } from "@/api/types";
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { PastelStat } from "@/components/ui";
import { useI18n } from "@/i18n";
import { useAppTheme } from "@/theme";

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
    <View className="overflow-hidden rounded-[22px] border border-line/60 bg-surface">
      {items.map((item, index) => (
        <Pressable
          key={item.href}
          onPress={() => router.push(item.href as never)}
          accessibilityRole="button"
          accessibilityLabel={item.title}
        >
          <View
            className={`min-h-[58px] flex-row items-center gap-3.5 px-4 py-2.5 ${
              index !== items.length - 1 ? "border-b border-line/40" : ""
            }`}
          >
          <View
            className={`h-9 w-9 items-center justify-center rounded-[10px] ${
              item.tone === "mint"
                ? "bg-clinical-500"
                : item.tone === "peach"
                  ? "bg-warning"
                  : item.tone === "sky"
                    ? "bg-brand"
                    : "bg-danger"
            }`}
          >
            <AppIcon
              name={item.icon}
              size={18}
              color="#FFFFFF"
            />
          </View>
          <Text className="flex-1 font-alexandria-semibold text-[14px] text-ink-primary">
            {item.title}
          </Text>
          {item.count !== undefined ? (
            <View className="min-w-7 rounded-full bg-muted/80 px-2 py-0.5">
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
      ))}
    </View>
  );
}
