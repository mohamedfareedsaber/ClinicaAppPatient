import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, PrimaryButton, Screen, StatusBadge, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function RequestsScreen() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  const parsedType = type ? Number(type) : 1;
  const requestType: 1 | 2 | 3 = parsedType === 2 || parsedType === 3 ? parsedType : 1;
  const { t } = useI18n();
  const title = requestType === 1 ? t('labs') : requestType === 2 ? t('radiology') : requestType === 3 ? t('instructions') : t('requestDetails');
  const query = usePagedQuery(['medical-requests', requestType], (page) => emrService.requests(page, requestType));

  return (
    <Screen scroll={false}>
      <AppHeader title={title} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface className="p-3" onPress={() => router.push(`/emr/request/${item.id}`)}>
              <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-50">
                  <Ionicons name={item.type === 1 ? 'flask-outline' : item.type === 2 ? 'scan-outline' : 'document-text-outline'} size={22} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text className="flex-1 font-alexandria-semibold text-[13px] text-ink-primary">{item.typeName}</Text>
                    {item.resultsCount > 0 ? <StatusBadge text={t('resultCount', { count: item.resultsCount })} tone="success" /> : null}
                  </View>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{item.doctorName} · {formatDate(item.visitDate)}</Text>
                  <Text className="mt-2 font-alexandria text-[12px] leading-4 text-ink-secondary" numberOfLines={2}>{item.itemNames.join('، ')}</Text>
                </View>
              </View>
              {item.canUploadResult ? (
                <PrimaryButton
                  title={t('uploadResult')}
                  variant="outline"
                  className="mt-3 min-h-[42px]"
                  onPress={() => router.push({ pathname: '/upload-result', params: { requestId: item.id } })}
                />
              ) : null}
            </Surface>
        )}
      />
    </Screen>
  );
}
