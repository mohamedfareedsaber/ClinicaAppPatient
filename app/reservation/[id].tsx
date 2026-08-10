import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "@tanstack/react-query";
import * as Calendar from "expo-calendar";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Platform, Text, View } from "react-native";

import { bookingService, catalogService } from "@/api/services";
import {
  AppHeader,
  InitialAvatar,
  PrimaryButton,
  Screen,
  StateView,
  StatusBadge,
  Surface,
} from "@/components/ui";
import { useI18n } from "@/i18n";
import { formatDate, formatTime } from "@/lib/format";
import { queryClient } from "@/lib/query";
import { useBookingStore } from "@/store/booking";

export default function ReservationDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const reservationId = Number(id);
  const { t } = useI18n();
  const [openedAt] = useState(Date.now);
  const [actionError, setActionError] = useState<string | null>(null);
  const startReschedule = useBookingStore((state) => state.startReschedule);
  const query = useQuery({
    queryKey: ["reservation", reservationId],
    queryFn: () => bookingService.details(reservationId),
    enabled: Number.isFinite(reservationId),
  });
  const cancel = useMutation({
    mutationFn: () =>
      bookingService.cancel(reservationId, t("cancelledByPatient")),
    onMutate: () => setActionError(null),
    onSuccess: async () => {
      await Promise.all([
        query.refetch(),
        queryClient.invalidateQueries({ queryKey: ["reservations"] }),
      ]);
    },
    onError: (error) =>
      setActionError(error instanceof Error ? error.message : t("error")),
  });

  const reservation = query.data;
  const actionable = Boolean(
    reservation &&
    [1, 2].includes(reservation.status) &&
    new Date(`${reservation.visitDate}T${reservation.toTime}`).getTime() >
      openedAt,
  );

  const openDirections = () => {
    if (!reservation) return;
    const queryText = encodeURIComponent(
      reservation.branchAddress || reservation.branchName,
    );
    const url = Platform.select({
      ios: `http://maps.apple.com/?q=${queryText}`,
      default: `https://www.google.com/maps/search/?api=1&query=${queryText}`,
    });
    if (url) void Linking.openURL(url);
  };

  const addToCalendar = async () => {
    if (!reservation) return;
    const permission = await Calendar.requestCalendarPermissionsAsync();
    if (!permission.granted) return;
    const calendar = await Calendar.getDefaultCalendarAsync();
    await Calendar.createEventAsync(calendar.id, {
      title: t("appointmentWith", { doctor: reservation.doctorName }),
      location: reservation.branchAddress || reservation.branchName,
      startDate: new Date(`${reservation.visitDate}T${reservation.fromTime}`),
      endDate: new Date(`${reservation.visitDate}T${reservation.toTime}`),
      notes: reservation.reservationCode,
      alarms: [{ relativeOffset: -60 }],
    });
    Alert.alert(t("calendarAdded"), t("calendarAddedBody"));
  };

  const reschedule = async () => {
    if (!reservation) return;
    setActionError(null);
    try {
      const doctor = await catalogService.doctor(reservation.doctorId);
      const branch = doctor.branches.find(
        (item) => item.branchId === reservation.branchId,
      );
      if (!branch) throw new Error(t("branchUnavailable"));
      startReschedule(reservation.id, doctor, branch);
      router.push("/booking/slot");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t("error"));
    }
  };

  return (
    <Screen
      refreshing={query.isRefetching}
      onRefresh={() => void query.refetch()}
    >
      <AppHeader
        title={t("reservationDetails")}
        subtitle={reservation?.reservationCode}
      />
      <StateView
        loading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
      >
        {reservation ? (
          <View className="gap-3">
            <Surface className="overflow-hidden border-brand-200 p-0">
              <View className="h-1.5 bg-brand-600" />
              <View className="p-4">
                <View className="flex-row items-start gap-3">
                  <InitialAvatar name={reservation.doctorName} size={52} />
                  <View className="flex-1">
                    <Text className="font-alexandria-bold text-[16px] text-ink-primary">
                      {reservation.doctorName}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                      {reservation.specialtyName}
                    </Text>
                  </View>
                  <StatusBadge
                    text={reservation.statusName}
                    tone={
                      reservation.status === 5
                        ? "danger"
                        : reservation.status === 4
                          ? "neutral"
                          : "success"
                    }
                  />
                </View>
                <View className="my-4 h-px bg-line" />
                <View className="gap-3">
                  <View className="flex-row items-center gap-3">
                    <Ionicons
                      name="calendar-outline"
                      size={19}
                      color="#2D7EC5"
                    />
                    <Text className="font-alexandria-medium text-[12px] text-ink-primary">
                      {formatDate(reservation.visitDate)} ·{" "}
                      {formatTime(reservation.fromTime)}
                    </Text>
                  </View>
                  <View className="flex-row items-start gap-3">
                    <Ionicons
                      name="location-outline"
                      size={19}
                      color="#2D7EC5"
                    />
                    <View className="flex-1">
                      <Text className="font-alexandria-medium text-[12px] text-ink-primary">
                        {reservation.branchName}
                      </Text>
                      {reservation.branchAddress ? (
                        <Text className="mt-1 font-alexandria text-[12px] leading-4 text-ink-secondary">
                          {reservation.branchAddress}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <View className="flex-row items-center gap-3">
                    <Ionicons name="ticket-outline" size={19} color="#2D7EC5" />
                    <Text className="font-alexandria-medium text-[12px] text-accent">
                      {reservation.reservationCode}
                    </Text>
                  </View>
                </View>
              </View>
            </Surface>

            {actionable ? (
              <View className="flex-row gap-2">
                <PrimaryButton
                  title={t("directions")}
                  variant="outline"
                  className="flex-1"
                  onPress={openDirections}
                />
                <PrimaryButton
                  title={t("addCalendar")}
                  variant="soft"
                  className="flex-1"
                  onPress={() => void addToCalendar()}
                />
              </View>
            ) : null}

            {reservation.notes ? (
              <Surface className="bg-elevated">
                <Text className="font-alexandria text-[11px] leading-5 text-ink-secondary">
                  {reservation.notes}
                </Text>
              </Surface>
            ) : null}

            {reservation.cancellationReason ? (
              <Surface className="border-red-100 bg-red-50">
                <Text className="font-alexandria-semibold text-[12px] text-danger">
                  {t("cancellationReason")}
                </Text>
                <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                  {reservation.cancellationReason}
                </Text>
              </Surface>
            ) : null}

            {actionError ? (
              <Surface className="border-red-100 bg-red-50">
                <Text className="font-alexandria-medium text-[11px] leading-5 text-danger">
                  {actionError}
                </Text>
              </Surface>
            ) : null}

            {reservation.canCancel || reservation.canReschedule ? (
              <View className="flex-row gap-2">
                {reservation.canReschedule ? (
                  <PrimaryButton
                    title={t("reschedule")}
                    variant="outline"
                    className="flex-1"
                    onPress={() => void reschedule()}
                  />
                ) : null}
                {reservation.canCancel ? (
                  <PrimaryButton
                    title={t("cancel")}
                    variant="danger"
                    className="flex-1"
                    loading={cancel.isPending}
                    onPress={() =>
                      Alert.alert(t("cancel"), t("cancelReservationQuestion"), [
                        { text: t("back"), style: "cancel" },
                        {
                          text: t("cancel"),
                          style: "destructive",
                          onPress: () => cancel.mutate(),
                        },
                      ])
                    }
                  />
                ) : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
