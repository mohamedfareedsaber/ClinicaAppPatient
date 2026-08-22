import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { AppHeader, Screen, StateView, StatusBadge, Surface } from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function DoctorVisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visitId = Number(id);
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ['doctor-visit', visitId],
    queryFn: () => doctorDemoService.visit(visitId),
    enabled: Number.isFinite(visitId)
  });
  const data = query.data;

  return (
    <Screen>
      <AppHeader title={t('visitDetails')} subtitle={data?.visitCode ?? undefined} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {data ? (
          <View className="gap-3">
            <Surface className="border-brand-200 p-4">
              <View className="flex-row items-start justify-between">
                <View>
                  <Text className="font-alexandria-bold text-[16px] text-ink-primary">{data.doctorName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{data.specialtyName}</Text>
                </View>
                <StatusBadge text={data.statusName} tone="success" />
              </View>
              <View className="mt-4 flex-row gap-4 rounded-control bg-brand-50 p-3">
                <View className="flex-row items-center gap-1.5">
                  <AppIcon name="calendar" size={16} />
                  <Text className="font-alexandria-medium text-[11px] text-ink-primary">
                    {formatDate(data.visitDate)}
                  </Text>
                </View>
                <View className="flex-1 flex-row items-center gap-1.5">
                  <AppIcon name="mapPin" size={16} />
                  <Text className="flex-1 font-alexandria-medium text-[11px] text-ink-primary" numberOfLines={1}>
                    {data.branchName}
                  </Text>
                </View>
              </View>
            </Surface>

            {data.complaint ? (
              <Surface className="p-4">
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{t('complaint')}</Text>
                <Text className="mt-2 font-alexandria text-[12px] leading-6 text-ink-secondary">{data.complaint}</Text>
              </Surface>
            ) : null}

            {[
              { label: t('diagnoses'), count: data.diagnoses.length },
              { label: t('prescriptions'), count: data.prescriptions.length },
              { label: t('labs'), count: data.labRequests.length },
              { label: t('radiology'), count: data.radRequests.length }
            ].map((item) => (
              <Surface key={item.label} className="p-4">
                <View className="flex-row items-center justify-between">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.label}</Text>
                  <View className="rounded-full bg-brand-50 px-2.5 py-1">
                    <Text className="font-alexandria-semibold text-[12px] text-accent">{item.count}</Text>
                  </View>
                </View>
              </Surface>
            ))}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
