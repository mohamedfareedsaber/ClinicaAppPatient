import { Ionicons } from "@expo/vector-icons";
import { Redirect } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";

import { AppHeader, IconButton, Screen, Surface } from "@/components/ui";
import { developmentToolsEnabled } from "@/config/development";
import { env } from "@/config/env";
import { useI18n } from "@/i18n";
import {
  type ApiRequestEntry,
  type ApiRequestState,
  useApiDebugStore,
} from "@/store/api-debug";
import { useAppTheme } from "@/theme";

type Filter = "all" | ApiRequestState;

export default function ApiRequestsScreen() {
  const { t, rtl } = useI18n();
  const theme = useAppTheme();
  const entries = useApiDebugStore((state) => state.entries);
  const clear = useApiDebugStore((state) => state.clear);
  const [filter, setFilter] = useState<Filter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => entries.filter((entry) => filter === "all" || entry.state === filter),
    [entries, filter],
  );

  if (!developmentToolsEnabled) {
    return <Redirect href="/(tabs)/profile" />;
  }

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: t("apiFilterAll") },
    { value: "success", label: t("apiFilterSuccess") },
    { value: "error", label: t("apiFilterErrors") },
    { value: "pending", label: t("apiFilterPending") },
  ];

  return (
    <Screen scroll={false} contentClassName="flex-1 pb-2">
      <AppHeader
        title={t("apiRequests")}
        subtitle={t("developmentOnly")}
        right={
          <IconButton
            icon="trash-outline"
            label={t("clearApiRequests")}
            variant="ghost"
            onPress={clear}
          />
        }
      />

      <Surface className="mb-3 overflow-hidden border-brand-200 bg-brand-900 p-4">
        <View className="absolute -right-10 -top-14 h-32 w-32 rounded-full border-[18px] border-white/5" />
        <View className="flex-row items-center gap-3">
          <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-white/10">
            <Ionicons name="pulse-outline" size={23} color="#7DE0FF" />
          </View>
          <View className="flex-1">
            <Text className="font-alexandria-semibold text-[13px] text-white">
              {t("apiMonitorActive")}
            </Text>
            <Text className="mt-1 font-alexandria text-[10px] leading-4 text-white/65">
              {t("apiPrivacyNote")}
            </Text>
            <Text
              className="mt-2 font-alexandria text-[9px] leading-4 text-white/80"
              selectable
              style={{ writingDirection: "ltr", textAlign: "left" }}
            >
              {env.apiUrl}
            </Text>
          </View>
          <View className="min-w-11 rounded-[14px] bg-white/10 px-3 py-2">
            <Text className="text-center font-alexandria-bold text-[15px] text-white">
              {entries.length}
            </Text>
          </View>
        </View>
      </Surface>

      <View className="mb-3 flex-row gap-2">
        {filters.map((item) => {
          const selected = filter === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              className={`min-h-11 flex-1 items-center justify-center rounded-[14px] border px-1 ${
                selected
                  ? "border-brand-600 bg-brand-600"
                  : "border-line bg-surface"
              }`}
              onPress={() => setFilter(item.value)}
            >
              <Text
                numberOfLines={1}
                className={`font-alexandria-medium text-[10px] ${
                  selected ? "text-white" : "text-ink-secondary"
                }`}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 16, gap: 10, flexGrow: 1 }}
        renderItem={({ item }) => (
          <RequestRow
            item={item}
            expanded={expandedId === item.id}
            rtl={rtl}
            brandColor={theme.colors.brand}
            onPress={() =>
              setExpandedId((current) => (current === item.id ? null : item.id))
            }
          />
        )}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center px-8 py-16">
            <View className="h-16 w-16 items-center justify-center rounded-[22px] bg-brand-50">
              <Ionicons
                name="git-network-outline"
                size={30}
                color={theme.colors.brand}
              />
            </View>
            <Text className="mt-4 text-center font-alexandria-semibold text-[14px] text-ink-primary">
              {t("noApiRequests")}
            </Text>
            <Text className="mt-2 text-center font-alexandria text-[11px] leading-5 text-ink-secondary">
              {t("noApiRequestsBody")}
            </Text>
          </View>
        }
      />
    </Screen>
  );
}

function RequestRow({
  item,
  expanded,
  rtl,
  brandColor,
  onPress,
}: {
  item: ApiRequestEntry;
  expanded: boolean;
  rtl: boolean;
  brandColor: string;
  onPress: () => void;
}) {
  const { t, language } = useI18n();
  const tone = {
    pending: {
      background: "bg-amber-50",
      text: "text-amber-700",
      icon: "time-outline" as const,
    },
    success: {
      background: "bg-clinical-50",
      text: "text-clinical-700",
      icon: "checkmark-circle-outline" as const,
    },
    error: {
      background: "bg-red-50",
      text: "text-danger",
      icon: "alert-circle-outline" as const,
    },
  }[item.state];
  const stateLabel =
    item.state === "pending"
      ? t("apiStatePending")
      : item.state === "success"
        ? t("apiStateSuccess")
        : t("apiStateError");
  const time = new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(item.startedAt);

  return (
    <Surface
      onPress={onPress}
      accessibilityLabel={`${item.method} ${item.path}`}
      className="p-3.5"
    >
      <View className="flex-row items-start gap-3">
        <View
          className={`min-w-[52px] rounded-[12px] ${tone.background} px-2 py-2`}
        >
          <Text
            className={`text-center font-alexandria-bold text-[10px] ${tone.text}`}
          >
            {item.method}
          </Text>
        </View>
        <View className="flex-1">
          <Text
            numberOfLines={expanded ? undefined : 1}
            style={{ writingDirection: "ltr", textAlign: "left" }}
            className="font-alexandria-medium text-[11px] leading-5 text-ink-primary"
          >
            {item.path}
          </Text>
          <View className="mt-1.5 flex-row flex-wrap items-center gap-x-3 gap-y-1">
            <View className="flex-row items-center gap-1">
              <Ionicons
                name={tone.icon}
                size={14}
                color={item.state === "error" ? "#E25568" : brandColor}
              />
              <Text
                className={`font-alexandria-medium text-[9px] ${tone.text}`}
              >
                {stateLabel}
              </Text>
            </View>
            {item.status ? (
              <Text className="font-alexandria text-[9px] text-ink-muted">
                HTTP {item.status}
              </Text>
            ) : null}
            {item.durationMs !== undefined ? (
              <Text className="font-alexandria text-[9px] text-ink-muted">
                {item.durationMs} ms
              </Text>
            ) : null}
            <Text className="font-alexandria text-[9px] text-ink-muted">
              {time}
            </Text>
          </View>
        </View>
        <Ionicons
          name={
            expanded ? "chevron-up" : rtl ? "chevron-back" : "chevron-forward"
          }
          size={17}
          color={brandColor}
        />
      </View>

      {expanded ? (
        <View className="mt-3 gap-2 border-t border-line pt-3">
          {item.requestSummary ? (
            <Detail label={t("apiRequest")} value={item.requestSummary} />
          ) : null}
          {item.responseSummary ? (
            <Detail label={t("apiResponse")} value={item.responseSummary} />
          ) : null}
        </View>
      ) : null}
    </Surface>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <View className="rounded-[14px] bg-muted px-3 py-2.5">
      <Text className="font-alexandria-semibold text-[9px] text-ink-muted">
        {label}
      </Text>
      <Text
        className="mt-1 font-alexandria text-[10px] leading-5 text-ink-primary"
        selectable
      >
        {value}
      </Text>
    </View>
  );
}
