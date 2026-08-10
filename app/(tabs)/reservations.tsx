import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { bookingService } from "@/api/services";
import type { Reservation } from "@/api/types";
import { PagedFlatList } from "@/components/PagedFlatList";
import {
  AppHeader,
  PrimaryButton,
  Screen,
  StatusBadge,
  Surface,
} from "@/components/ui";
import { usePagedQuery } from "@/hooks/usePagedQuery";
import { useI18n } from "@/i18n";
import { formatDate, formatTime } from "@/lib/format";

type Scope = "upcoming" | "past";

export default function ReservationsScreen() {
  const { t, rtl } = useI18n();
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
      <View className="mb-4 flex-row rounded-[20px] border border-line bg-surface p-1.5">
        {scopes.map((item) => (
          <Pressable
            key={item.value}
            className={`min-h-11 flex-1 items-center justify-center rounded-[15px] ${scope === item.value ? "bg-brand-900" : "bg-transparent"}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: scope === item.value }}
            onPress={() => {
              if (scope === item.value) void query.refetch();
              else setScope(item.value);
            }}
          >
            <Text
              className={`font-alexandria-semibold text-[10px] ${scope === item.value ? "text-white" : "text-ink-muted"}`}
            >
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <PagedFlatList
        query={query}
        keyExtractor={(item: Reservation) => String(item.id)}
        renderItem={({ item }: { item: Reservation }) => {
          const cancelled =
            item.status === 5 || Boolean(item.cancellationReason);
          return (
            <Surface
              className="relative min-h-[126px] overflow-hidden p-4"
              onPress={() => router.push(`/reservation/${item.id}`)}
            >
              <View
                className={`absolute bottom-0 top-0 w-1.5 ${cancelled ? "bg-danger" : scope === "past" ? "bg-ink-muted" : "bg-clinical-500"}`}
              />
              <View className="flex-row items-center gap-3">
                <View className="h-[82px] w-[72px] items-center justify-center rounded-[20px] border border-brand-100 bg-brand-50 px-1">
                  <Ionicons
                    name="calendar-clear-outline"
                    size={18}
                    color="#2D7EC5"
                  />
                  <Text className="mt-1 text-center font-alexandria-bold text-[11px] text-ink-primary">
                    {formatDate(item.visitDate)}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                    {formatTime(item.fromTime)}
                  </Text>
                </View>
                <View className="flex-1 gap-1">
                  <Text className="font-alexandria-bold text-[14px] text-ink-primary">
                    {item.doctorName}
                  </Text>
                  <Text className="font-alexandria text-[11px] text-ink-secondary">
                    {item.specialtyName}
                  </Text>
                  <View className="flex-row items-center gap-1">
                    <Ionicons
                      name="location-outline"
                      size={12}
                      color="#71889D"
                    />
                    <Text
                      className="flex-1 font-alexandria text-[11px] text-ink-secondary"
                      numberOfLines={1}
                    >
                      {item.branchName}
                    </Text>
                  </View>
                  <View className="mt-1 flex-row items-center gap-2">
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
                    <Text className="font-alexandria text-[11px] text-ink-muted">
                      {item.reservationCode}
                    </Text>
                  </View>
                </View>
                <View className="h-10 w-10 items-center justify-center rounded-[15px] bg-elevated">
                  <Ionicons
                    name={rtl ? "chevron-back" : "chevron-forward"}
                    size={18}
                    color="#8096AA"
                  />
                </View>
              </View>
            </Surface>
          );
        }}
      />
      <PrimaryButton
        title={t("newBooking")}
        icon="add"
        className="mb-2 mt-3"
        onPress={() => router.push("/booking/doctors")}
      />
    </Screen>
  );
}
