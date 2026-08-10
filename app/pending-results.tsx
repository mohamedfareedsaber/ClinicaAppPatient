import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { resultsService } from '@/api/services';
import { AppHeader, PrimaryButton, Screen, StateView, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function PendingResultsScreen() {
  const { t } = useI18n();
  const query = useQuery({ queryKey: ['pending-results'], queryFn: resultsService.pending });
  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('pendingResults')} />
      <StateView loading={query.isLoading} error={query.error} empty={!query.data?.length} onRetry={() => void query.refetch()}>
        <View className="gap-2.5">
          {query.data?.map((item) => (
            <Surface key={item.id} className="border-amber-100 p-3">
              <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-amber-50">
                  <Ionicons name="flask-outline" size={22} color="#E98A19" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.typeName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{item.doctorName} · {formatDate(item.visitDate)}</Text>
                  <Text className="mt-2 font-alexandria text-[12px] leading-4 text-ink-secondary">{item.itemNames.join('، ')}</Text>
                </View>
                <View className="rounded-full bg-amber-50 px-2.5 py-1.5">
                  <Text className="font-alexandria-semibold text-[11px] text-amber-700">
                    {t('daysAgo', { count: item.daysSinceRequest })}
                  </Text>
                </View>
              </View>
              <PrimaryButton
                title={t('uploadResult')}
                className="mt-3 min-h-[44px]"
                onPress={() => router.push({ pathname: '/upload-result', params: { requestId: item.id } })}
              />
            </Surface>
          ))}
        </View>
      </StateView>
    </Screen>
  );
}
