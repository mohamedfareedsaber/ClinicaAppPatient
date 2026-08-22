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
import { formatDate, formatTime } from "@/lib/format";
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
              className="relative min-h-[124px] overflow-hidden p-4"
              onPress={() => router.push(`/reservation/${item.id}`)}
            >
              <View className="flex-row items-center gap-3.5">
                <View className="h-[84px] w-[76px] items-center justify-center rounded-[16px] bg-brand-50 border border-brand-100 px-1">
                  <AppIcon name="calendar" size={18} color={theme.colors.brand} />
                  <Text className="mt-1 text-center font-alexandria-bold text-[11px] text-ink-primary">
                    {formatDate(item.visitDate)}
                  </Text>
                  <Text className="mt-0.5 font-alexandria-bold text-[10px] text-brand">
                    {formatTime(item.fromTime)}
                  </Text>
                </View>
                <View className="flex-1 gap-1">
                  <Text className="font-alexandria-bold text-[15px] text-ink-primary" numberOfLines={1}>
                    {item.doctorName}
                  </Text>
                  <Text className="font-alexandria-medium text-[12px] text-ink-secondary">
                    {item.specialtyName}
                  </Text>
                  <View className="flex-row items-center gap-1.5 mt-0.5">
                    <AppIcon name="mapPin" size={13} color={theme.colors.muted} />
                    <Text
                      className="flex-1 font-alexandria text-[11px] text-ink-secondary"
                      numberOfLines={1}
                    >
                      {item.branchName}
                    </Text>
                  </View>
                  <View className="mt-1 flex-row items-center justify-between">
                    <StatusBadge
                      text={item.statusName}
                      tone={
                        cancelled
                          ? "danger"
                          : scope === "past"
                            ? "neutral"
                            : "success"
                      }
                    />
                    <Text className="font-alexandria-bold text-[10px] text-ink-muted">
                      #{item.reservationCode}
                    </Text>
                  </View>
                </View>
                <AppIcon name={rtl ? "chevronLeft" : "chevronRight"} size={16} color={theme.colors.muted} />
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
