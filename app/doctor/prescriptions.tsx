import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { AppHeader, Screen, StateView, Surface } from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function DoctorPrescriptionsScreen() {
  const { t, rtl } = useI18n();
  const query = useQuery({
    queryKey: ['doctor-prescriptions'],
    queryFn: doctorDemoService.prescriptions
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('prescriptions')} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        <View className="gap-2">
          {query.data?.map((item) => (
            <Pressable key={item.id} onPress={() => router.push(`/doctor/prescription/${item.id}` as never)}>
              <Surface className="p-4">
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-full bg-clinical-50">
                    <AppIcon name="pill" size={22} tone="success" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.doctorName}</Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                      {formatDate(item.visitDate)} · {t('medicineCount', { count: item.medicinesCount })}
                    </Text>
                  </View>
                  <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} muted />
                </View>
              </Surface>
            </Pressable>
          ))}
        </View>
      </StateView>
    </Screen>
  );
}
