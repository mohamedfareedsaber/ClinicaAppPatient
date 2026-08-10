import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { AppHeader, Screen, StateView, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function PrescriptionDetailsScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const prescriptionId = Number(id);
  const query = useQuery({
    queryKey: ['prescription', prescriptionId],
    queryFn: () => emrService.prescription(prescriptionId),
    enabled: Number.isFinite(prescriptionId)
  });
  return (
    <Screen>
      <AppHeader title={t('prescriptionDetails')} subtitle={query.data ? formatDate(query.data.visitDate) : undefined} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {query.data ? (
          <View className="gap-3">
            <Surface className="border-clinical-100 bg-clinical-50">
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-surface">
                  <Ionicons name="medical-outline" size={24} color="#16876F" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[15px] text-ink-primary">{query.data.doctorName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                    {t('medicineCount', { count: query.data.medicines.length })}
                  </Text>
                </View>
              </View>
            </Surface>
            {query.data.medicines.map((medicine, index) => (
              <Surface key={medicine.id}>
                <View className="flex-row items-start gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-50">
                    <Text className="font-alexandria-bold text-[12px] text-accent">{index + 1}</Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{medicine.medicineName}</Text>
                    <View className="mt-3 gap-2">
                      {[medicine.doseText, medicine.frequencyText, medicine.durationText, medicine.routeName, medicine.mealTimeName]
                        .filter(Boolean)
                        .map((value) => (
                          <View key={value} className="flex-row items-center gap-2">
                            <View className="h-1.5 w-1.5 rounded-full bg-clinical-500" />
                            <Text className="font-alexandria text-[11px] text-ink-secondary">{value}</Text>
                          </View>
                        ))}
                    </View>
                  </View>
                </View>
              </Surface>
            ))}
            {query.data.recommendation ? (
              <Surface>
                <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{t('doctorRecommendations')}</Text>
                <Text className="mt-2 font-alexandria text-[11px] leading-5 text-ink-secondary">{query.data.recommendation}</Text>
              </Surface>
            ) : null}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
