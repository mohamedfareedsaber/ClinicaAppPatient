import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { catalogService } from '@/api/services';
import { AppIcon } from "@/components/AppIcon";
import { AppHeader, BookingStepper, InitialAvatar, PrimaryButton, Screen, SectionHeading, StateView, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { todayClinicDate } from '@/lib/clinicTime';
import { formatDay, formatTime, localizedName } from '@/lib/format';
import { useBookingStore } from '@/store/booking';
import { useAppTheme } from '@/theme';

export default function SlotScreen() {
  const { t, language, rtl } = useI18n();
  const theme = useAppTheme();
  const doctor = useBookingStore((state) => state.doctor);
  const branch = useBookingStore((state) => state.branch);
  const selectedDate = useBookingStore((state) => state.date);
  const selectedSlot = useBookingStore((state) => state.slot);
  const setDate = useBookingStore((state) => state.setDate);
  const clearDate = useBookingStore((state) => state.clearDate);
  const setSlot = useBookingStore((state) => state.setSlot);
  const [page, setPage] = useState(0);
  const todayKey = todayClinicDate();

  const days = useQuery({
    queryKey: ['available-days', doctor?.id, branch?.branchId, todayKey],
    queryFn: () =>
      catalogService.availableDaysForBooking(
        doctor!.id,
        branch!.branchId,
        branch!.workingDays,
      ),
    enabled: Boolean(doctor && branch),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always'
  });
  const availableDays = useMemo(
    () =>
      (days.data ?? []).filter(
        (day) => day.isWorkingDay && !day.isFull && day.availableSlots > 0
      ),
    [days.data]
  );
  const maxPage = Math.max(0, Math.ceil(availableDays.length / 10) - 1);
  const visibleDays = availableDays.slice(page * 10, page * 10 + 10);
  const slots = useQuery({
    queryKey: ['slots', doctor?.id, branch?.branchId, selectedDate],
    queryFn: () => catalogService.slots(doctor!.id, branch!.branchId, selectedDate!),
    enabled: Boolean(doctor && branch && selectedDate)
  });

  useEffect(() => {
    if (page > maxPage) setPage(maxPage);
  }, [maxPage, page]);

  useEffect(() => {
    if (selectedDate && days.data && !availableDays.some((day) => day.date === selectedDate)) {
      clearDate();
    }
  }, [availableDays, clearDate, days.data, selectedDate]);

  if (!doctor || !branch) {
    router.replace('/booking/doctors');
    return null;
  }

  return (
    <Screen refreshing={days.isRefetching} onRefresh={() => void days.refetch()}>
      <AppHeader
        title={t('chooseDayTime')}
        subtitle={t('availableDaysRange', {
          from: availableDays.length ? page * 10 + 1 : 0,
          to: Math.min(page * 10 + 10, availableDays.length),
          count: availableDays.length
        })}
      />
      <BookingStepper step={3} />

      <Surface className="mb-4 border-brand-100 bg-brand-50 p-3.5">
        <View className="flex-row items-center gap-3">
          <InitialAvatar name={localizedName(doctor.nameAr, doctor.nameEn, language)} size={42} />
          <View className="flex-1">
            <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{localizedName(doctor.nameAr, doctor.nameEn, language)}</Text>
            <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{branch.branchName}</Text>
          </View>
        </View>
      </Surface>

      <StateView
        loading={days.isLoading}
        error={days.error}
        empty={!days.isLoading && availableDays.length === 0}
        emptyText={t('noAvailableDays')}
        onRetry={() => void days.refetch()}>
        <View className="gap-4">
          <View className="flex-row items-center justify-between">
            <Pressable
              disabled={page === 0}
              accessibilityRole="button"
              accessibilityLabel={t('back')}
              accessibilityState={{ disabled: page === 0 }}
              onPress={() => setPage((value) => Math.max(0, value - 1))}>
              <View className={`h-11 w-11 items-center justify-center rounded-full ${page > 0 ? 'bg-brand-50' : 'bg-elevated'}`}>
                <AppIcon name={rtl ? 'chevronRight' : 'chevronLeft'} size={19} color={page > 0 ? theme.colors.brand : theme.colors.iconMuted} />
              </View>
            </Pressable>
            <View>
              <Text className="text-center font-alexandria-semibold text-[14px] text-ink-primary">{t('chooseAvailableDay')}</Text>
              <Text className="mt-1 text-center font-alexandria text-[12px] text-ink-secondary">{t('tenDaysAtATime')}</Text>
            </View>
            <Pressable
              disabled={page >= maxPage}
              accessibilityRole="button"
              accessibilityLabel={t('next')}
              accessibilityState={{ disabled: page >= maxPage }}
              onPress={() => setPage((value) => Math.min(maxPage, value + 1))}>
              <View className={`h-11 w-11 items-center justify-center rounded-full ${page < maxPage ? 'bg-brand-50' : 'bg-elevated'}`}>
                <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={19} color={page < maxPage ? theme.colors.brand : theme.colors.iconMuted} />
              </View>
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
            {visibleDays.map((day) => {
              const label = formatDay(day.date);
              const selected = selectedDate === day.date;
              return (
                <Pressable
                  key={day.date}
                  accessibilityRole="radio"
                  accessibilityLabel={`${label.weekday} ${label.day} ${label.month}`}
                  accessibilityState={{ checked: selected }}
                  onPress={() => setDate(day.date)}>
                  <View
                    className={`h-[118px] w-[88px] items-center justify-center rounded-[24px] border ${
                      selected
                        ? 'border-brand-600 bg-brand-600 shadow-md shadow-brand-600/30'
                        : 'border-line/70 bg-surface'
                    }`}>
                    <Text className={`font-alexandria-medium text-[11px] ${selected ? 'text-white/80' : 'text-ink-muted'}`}>{label.weekday}</Text>
                    <Text className={`my-1.5 font-alexandria-bold text-[26px] ${selected ? 'text-white' : 'text-ink-primary'}`}>{label.day}</Text>
                    <Text className={`px-1 text-center font-alexandria-semibold text-[9px] leading-4 ${selected ? 'text-white/90' : 'text-accent'}`}>
                      {t('availableCount', { count: day.availableSlots })}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>

          {selectedDate ? (
            <>
              <SectionHeading title={t('availableTimes')} />
              <StateView
                loading={slots.isLoading}
                error={slots.error}
                empty={!slots.data?.slots.length}
                onRetry={() => void slots.refetch()}>
                <View className="flex-row flex-wrap gap-2.5">
                  {slots.data?.slots.map((slot) => {
                    const selected = selectedSlot?.fromTime === slot.fromTime;
                    return (
                      <Pressable
                        key={`${slot.fromTime}-${slot.toTime}`}
                        disabled={!slot.isAvailable}
                        accessibilityRole="radio"
                        accessibilityLabel={formatTime(slot.fromTime)}
                        accessibilityState={{
                          checked: selected,
                          disabled: !slot.isAvailable
                        }}
                        onPress={() => setSlot(slot)}
                        style={{ width: '48%', flexGrow: 1 }}>
                        <View
                          className={`min-h-[74px] rounded-[22px] border px-4 py-3 ${
                            selected
                              ? 'border-brand-600 bg-brand-600 shadow-md shadow-brand-600/25'
                              : slot.isAvailable
                                ? 'border-line/70 bg-surface'
                                : 'border-line bg-elevated opacity-50'
                          }`}>
                          <View className="flex-row items-center justify-between">
                            <Text className={`font-alexandria-bold text-[15px] ${selected ? 'text-white' : slot.isAvailable ? 'text-ink-primary' : 'text-ink-muted'}`}>
                              {formatTime(slot.fromTime)}
                            </Text>
                            {selected ? <AppIcon name="checkCircle" size={18} color="#FFFFFF" /> : null}
                          </View>
                          <Text className={`mt-1.5 font-alexandria-medium text-[10px] ${selected ? 'text-white/80' : 'text-ink-muted'}`}>
                            {slot.isAvailable ? t('available') : slot.unavailableReason || t('booked')}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </StateView>
            </>
          ) : null}

          <PrimaryButton
            title={t('continue')}
            disabled={!selectedSlot}
            onPress={() => router.push('/booking/confirm')}
          />
        </View>
      </StateView>
    </Screen>
  );
}
