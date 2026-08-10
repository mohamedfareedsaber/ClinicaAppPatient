import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { AppHeader, Screen, StateView, StatusBadge, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function VisitDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const visitId = Number(id);
  const { t, rtl } = useI18n();
  const query = useQuery({
    queryKey: ['visit', visitId],
    queryFn: () => emrService.visit(visitId),
    enabled: Number.isFinite(visitId)
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('visitDetails')} subtitle={query.data?.visitCode ?? undefined} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {query.data ? (
          <View className="gap-3">
            <Surface className="border-brand-200">
              <View className="flex-row items-start justify-between">
                <View>
                  <Text className="font-alexandria-bold text-[16px] text-ink-primary">{query.data.doctorName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{query.data.specialtyName}</Text>
                </View>
                <StatusBadge text={query.data.statusName} tone="success" />
              </View>
              <View className="mt-4 flex-row gap-4 rounded-control bg-brand-50 p-3">
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="calendar-outline" size={16} color="#2D7EC5" />
                  <Text className="font-alexandria-medium text-[11px] text-ink-primary">{formatDate(query.data.visitDate)}</Text>
                </View>
                <View className="flex-1 flex-row items-center gap-1.5">
                  <Ionicons name="location-outline" size={16} color="#2D7EC5" />
                  <Text className="flex-1 font-alexandria-medium text-[11px] text-ink-primary" numberOfLines={1}>{query.data.branchName}</Text>
                </View>
              </View>
            </Surface>

            {query.data.complaint ? (
              <Surface>
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{t('complaint')}</Text>
                <Text className="mt-2 font-alexandria text-[12px] leading-6 text-ink-secondary">{query.data.complaint}</Text>
              </Surface>
            ) : null}

            {[
              { label: t('diagnoses'), icon: 'shield-checkmark-outline' as const, count: query.data.diagnoses.length, action: () => router.push('/emr/diagnoses') },
              { label: t('prescriptions'), icon: 'medical-outline' as const, count: query.data.prescriptions.length, action: () => router.push('/emr/prescriptions') },
              { label: t('labs'), icon: 'flask-outline' as const, count: query.data.labRequests.length, action: () => router.push('/emr/requests?type=1') },
              { label: t('radiology'), icon: 'scan-outline' as const, count: query.data.radRequests.length, action: () => router.push('/emr/requests?type=2') }
            ].map((item) => (
              <Surface key={item.label} className="p-3" onPress={item.action}>
                <View className="flex-row items-center gap-3">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-50">
                    <Ionicons name={item.icon} size={20} color="#2D7EC5" />
                  </View>
                  <Text className="flex-1 font-alexandria-semibold text-[12px] text-ink-primary">{item.label}</Text>
                  <View className="rounded-full bg-brand-50 px-2.5 py-1"><Text className="font-alexandria-semibold text-[12px] text-accent">{item.count}</Text></View>
                  <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={17} color="#8096AA" />
                </View>
              </Surface>
            ))}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
