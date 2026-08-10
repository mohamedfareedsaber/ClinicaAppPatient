import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, Text, View } from 'react-native';

import { ApiError, errorCodes } from '@/api/errors';
import { bookingService } from '@/api/services';
import { AppHeader, BookingStepper, FormField, InitialAvatar, PrimaryButton, Screen, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate, formatTime, localizedName } from '@/lib/format';
import { queryClient } from '@/lib/query';
import { useBookingStore } from '@/store/booking';

export default function ConfirmBookingScreen() {
  const { t, language } = useI18n();
  const booking = useBookingStore();
  const mutation = useMutation({
    mutationFn: () => {
      const request = {
        doctorId: booking.doctor!.id,
        branchId: booking.branch!.branchId,
        visitDate: booking.date!,
        fromTime: booking.slot!.fromTime,
        toTime: booking.slot!.toTime,
        notes: booking.notes.trim() || undefined,
        idempotencyKey: booking.idempotencyKey
      };
      return booking.rescheduleReservationId
        ? bookingService.reschedule(booking.rescheduleReservationId, request)
        : bookingService.create(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['reservations'] });
      booking.reset();
      router.replace('/(tabs)/reservations');
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.code === errorCodes.slotNotAvailable) {
        await queryClient.invalidateQueries({
          queryKey: ['slots', booking.doctor?.id, booking.branch?.branchId, booking.date]
        });
        Alert.alert(t('slotGone'), error.message);
        router.replace('/booking/slot');
      }
    }
  });

  if (!booking.doctor || !booking.branch || !booking.date || !booking.slot) {
    router.replace('/booking/doctors');
    return null;
  }

  return (
    <Screen>
      <AppHeader title={t('confirmBooking')} />
      <BookingStepper step={4} />
      <View className="gap-4">
        <Text className="font-alexandria-semibold text-[16px] text-ink-primary">{t('bookingSummary')}</Text>
        <Surface className="overflow-hidden border-brand-200 p-0">
          <View className="h-1.5 bg-brand-600" />
          <View className="p-4">
            <View className="flex-row items-center gap-3">
              <InitialAvatar name={localizedName(booking.doctor.nameAr, booking.doctor.nameEn, language)} size={50} />
              <View className="flex-1">
                <Text className="font-alexandria-bold text-[15px] text-ink-primary">{localizedName(booking.doctor.nameAr, booking.doctor.nameEn, language)}</Text>
                <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{booking.doctor.specialtyName}</Text>
              </View>
            </View>
            <View className="my-4 h-px bg-line" />
            <View className="gap-3">
              <View className="flex-row items-center gap-3">
                <Ionicons name="calendar-outline" size={20} color="#2D7EC5" />
                <Text className="font-alexandria-medium text-[12px] text-ink-primary">
                  {formatDate(booking.date)} · {formatTime(booking.slot.fromTime)}
                </Text>
              </View>
              <View className="flex-row items-center gap-3">
                <Ionicons name="location-outline" size={20} color="#2D7EC5" />
                <Text className="font-alexandria-medium text-[12px] text-ink-primary">{booking.branch.branchName}</Text>
              </View>
            </View>
          </View>
        </Surface>
        <FormField
          label={t('notesOptional')}
          value={booking.notes}
          onChangeText={booking.setNotes}
          placeholder={t('notesOptional')}
          multiline
          numberOfLines={4}
          className="min-h-[96px]"
        />
        {mutation.error ? (
          <Surface className="border-red-100 bg-red-50">
            <Text className="font-alexandria-medium text-[12px] leading-5 text-danger">
              {mutation.error.message}
            </Text>
          </Surface>
        ) : null}
        <PrimaryButton
          title={t('confirmBooking')}
          loading={mutation.isPending}
          onPress={() => mutation.mutate()}
        />
      </View>
    </Screen>
  );
}
