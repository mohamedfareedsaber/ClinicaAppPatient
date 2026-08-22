import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import {
  AppHeader,
  InitialAvatar,
  PrimaryButton,
  Screen,
  StateView,
  StatusBadge,
  Surface
} from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate, formatTime, localizedName } from '@/lib/format';

export default function DoctorAppointmentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const appointmentId = Number(id);
  const { t, language } = useI18n();
  const query = useQuery({
    queryKey: ['doctor-appointment', appointmentId],
    queryFn: () => doctorDemoService.appointment(appointmentId),
    enabled: Number.isFinite(appointmentId)
  });
  const item = query.data;

  return (
    <Screen>
      <AppHeader title={t('reservationDetails')} subtitle={item?.reservationCode} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {item ? (
          <View className="gap-4">
            <Surface className="p-4">
              <View className="flex-row items-center gap-3">
                <InitialAvatar name={item.patientNameAr} size={52} />
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[16px] text-ink-primary">
                    {localizedName(item.patientNameAr, item.patientNameEn, language)}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{item.patientCode}</Text>
                </View>
                <StatusBadge text={item.statusName} tone="success" />
              </View>
            </Surface>

            <Surface className="gap-2 p-4">
              <Row label={t('date')} value={formatDate(item.visitDate)} />
              <Row label={t('time')} value={`${formatTime(item.fromTime)} — ${formatTime(item.toTime)}`} />
              <Row label={t('branch')} value={item.branchName} />
              <Row label={t('reservationCode')} value={item.reservationCode} />
              {item.notes ? <Row label={t('notesOptional')} value={item.notes} /> : null}
            </Surface>

            <PrimaryButton
              title={t('doctorOpenPatientFile')}
              onPress={() => router.push(`/doctor/patient/${item.patientId}` as never)}
            />
            <PrimaryButton
              title={t('doctorAddPrescriptionForPatient')}
              variant="outline"
              onPress={() =>
                router.push({
                  pathname: '/doctor/prescription/new' as never,
                  params: { patientId: String(item.patientId) }
                })
              }
            />
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-4 py-1">
      <Text className="font-alexandria text-[12px] text-ink-muted">{label}</Text>
      <Text className="flex-1 text-right font-alexandria-semibold text-[12px] text-ink-primary">{value}</Text>
    </View>
  );
}
