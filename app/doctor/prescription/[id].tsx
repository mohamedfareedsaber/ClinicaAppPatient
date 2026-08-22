import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { AppHeader, Screen, StateView, Surface } from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function DoctorPrescriptionDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const prescriptionId = Number(id);
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ['doctor-prescription', prescriptionId],
    queryFn: () => doctorDemoService.prescription(prescriptionId),
    enabled: Number.isFinite(prescriptionId)
  });
  const data = query.data;

  return (
    <Screen>
      <AppHeader title={t('prescriptionDetails')} subtitle={data ? formatDate(data.visitDate) : undefined} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {data ? (
          <View className="gap-3">
            {data.recommendation ? (
              <Surface className="p-4">
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{t('doctorRecommendations')}</Text>
                <Text className="mt-2 font-alexandria text-[12px] leading-6 text-ink-secondary">{data.recommendation}</Text>
              </Surface>
            ) : null}
            {data.followUpAfter ? (
              <Surface className="p-4">
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{t('nextFollowUp')}</Text>
                <Text className="mt-2 font-alexandria text-[12px] text-ink-secondary">{data.followUpAfter}</Text>
              </Surface>
            ) : null}
            {data.medicines.map((medicine) => (
              <Surface key={medicine.id} className="p-4">
                <Text className="font-alexandria-bold text-[14px] text-ink-primary">{medicine.medicineName}</Text>
                <Text className="mt-2 font-alexandria text-[12px] text-ink-secondary">
                  {medicine.doseText} · {medicine.frequencyText} · {medicine.durationText}
                </Text>
                {medicine.notes ? (
                  <Text className="mt-2 font-alexandria text-[12px] text-ink-muted">{medicine.notes}</Text>
                ) : null}
              </Surface>
            ))}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
