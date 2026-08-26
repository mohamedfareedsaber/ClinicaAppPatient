import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { bookingService } from "@/api/services";
import { AppIcon } from "@/components/AppIcon";
import type { Reservation } from "@/api/types";
import { PagedFlatList } from "@/components/PagedFlatList";
import {
  AppHeader,
  PrimaryButton,
  Screen,
  SegmentedControl,
  StatusBadge,
  Surface,
} from "@/components/ui";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useI18n } from "@/i18n";
import { formatTime } from "@/lib/format";
import { useAppTheme } from "@/theme";

type Scope = "upcoming" | "past";

export default function ReservationsScreen() {
  const { t, rtl } = useI18n();
  const theme = useAppTheme();
  const [scope, setScope] = useState<Scope>("upcoming");
  const query = usePagedQuery(["reservations", scope], (page) =>
    bookingService.list(scope, page),
  );

  const scopes: { value: Scope; label: string }[] = [
    { value: "upcoming", label: t("upcoming") },
    { value: "past", label: t("past") },
  ];

  return (
    <Screen scroll={false}>
      <AppHeader
        title={t("reservations")}
        subtitle={t("careJourney")}
        back={false}
      />
      <SegmentedControl
        value={scope}
        options={scopes}
        onChange={(next) => {
          if (next === scope) void query.refetch();
          else setScope(next);
        }}
      />

      <PagedFlatList
        query={query}
        keyExtractor={(item: Reservation) => String(item.id)}
        renderItem={({ item }: { item: Reservation }) => {
          const cancelled =
            item.status === 5 || Boolean(item.cancellationReason);
          return (
            <Surface
              className="relative min-h-[132px] overflow-hidden p-0"
              onPress={() => router.push(`/reservation/${item.id}`)}
            >
              <View className="flex-row">
                {/* Soft date rail */}
                <View
                  className="w-[92px] items-center justify-center px-2 py-5"
                  style={{
                    backgroundColor: theme.dark
                      ? "rgba(23,128,176,0.18)"
                      : "rgba(232,244,250,0.95)",
                    borderRightWidth: 1,
                    borderRightColor: theme.dark
                      ? "rgba(75,175,212,0.14)"
                      : "rgba(199,228,242,0.8)",
                  }}
                >
                  <Text className="font-alexandria-bold text-[24px] text-brand">
                    {new Date(item.visitDate).getDate()}
                  </Text>
                  <Text className="mt-0.5 font-alexandria-semibold text-[10px] uppercase text-ink-secondary">
                    {new Date(item.visitDate).toLocaleDateString(undefined, {
                      month: "short",
                    })}
                  </Text>
                  <View
                    className="mt-3 rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: theme.dark
                        ? "rgba(14,28,40,0.7)"
                        : "rgba(255,255,255,0.9)",
                    }}
                  >
                    <Text className="font-alexandria-bold text-[10px] text-brand">
                      {formatTime(item.fromTime)}
                    </Text>
                  </View>
                </View>

                <View className="flex-1 gap-1.5 px-4 py-4">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text
                      className="flex-1 font-alexandria-bold text-[15px] text-ink-primary"
                      numberOfLines={1}
                    >
                      {item.doctorName}
                    </Text>
                    <AppIcon
                      name={rtl ? "chevronLeft" : "chevronRight"}
                      size={16}
                      color={theme.colors.muted}
                    />
                  </View>
                  <Text className="font-alexandria-medium text-[12px] text-ink-secondary">
                    {item.specialtyName}
                  </Text>
                  <View className="mt-0.5 flex-row items-center gap-1.5">
                    <AppIcon name="mapPin" size={13} color={theme.colors.muted} />
                    <Text
                      className="flex-1 font-alexandria text-[11px] text-ink-secondary"
                      numberOfLines={1}
                    >
                      {item.branchName}
                    </Text>
                  </View>
                  <View className="mt-2.5 flex-row items-center justify-between">
                    <StatusBadge
                      text={item.statusName}
                      tone={
                        cancelled
                          ? "danger"
                          : scope === "past"
                            ? "neutral"
                            : "info"
                      }
                    />
                    <Text className="font-alexandria-bold text-[10px] text-ink-muted">
                      #{item.reservationCode}
                    </Text>
                  </View>
                </View>
              </View>
            </Surface>
          );
        }}
      />
      <PrimaryButton
        title={t("newBooking")}
        icon="plus"
        className="mb-2 mt-3"
        onPress={() => router.push("/booking/doctors")}
      />
    </Screen>
  );
}
