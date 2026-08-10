import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { AppHeader, PrimaryButton, Screen, StateView, StatusBadge, Surface, TimelineStep } from '@/components/ui';
import { useI18n } from '@/i18n';
import { fileSize, formatDate } from '@/lib/format';

export default function RequestDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const requestId = Number(id);
  const { t } = useI18n();
  const query = useQuery({
    queryKey: ['medical-request', requestId],
    queryFn: () => emrService.request(requestId),
    enabled: Number.isFinite(requestId)
  });
  const hasResults = Boolean(query.data?.results.length);
  const reviewed = Boolean(query.data?.results.some((result) => result.reviewStatus === 2));

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('requestDetails')} subtitle={query.data?.typeName} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {query.data ? (
          <View className="gap-3">
            <Surface className="border-brand-200">
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-50">
                  <Ionicons name="flask-outline" size={24} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[15px] text-ink-primary">{query.data.typeName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{query.data.doctorName} · {formatDate(query.data.visitDate)}</Text>
                </View>
              </View>
              <Text className="mt-4 font-alexandria-medium text-[12px] leading-5 text-ink-primary">{query.data.itemNames.join('، ')}</Text>
            </Surface>

            <Surface>
              <TimelineStep title={t('patientUploaded')} subtitle={hasResults ? t('patientFileReceived') : t('waitingForUpload')} done={hasResults} />
              <TimelineStep title={t('clinicReviewed')} subtitle={reviewed ? t('resultReviewed') : t('waitingForClinicReview')} done={reviewed} last />
            </Surface>

            {query.data.results.length ? (
              <View className="gap-2.5">
                <Text className="font-alexandria-semibold text-[15px] text-ink-primary">{t('uploadedResults')}</Text>
                {query.data.results.map((result) => (
                  <Surface key={result.id} className="p-3">
                    <View className="flex-row items-center gap-3">
                      <View className="h-12 w-10 items-center justify-center rounded-[10px] border border-brand-100 bg-brand-50">
                        <Ionicons name="document-outline" size={22} color="#2D7EC5" />
                      </View>
                      <View className="flex-1">
                        <Text className="font-alexandria-semibold text-[12px] text-ink-primary" numberOfLines={1}>{result.fileName}</Text>
                        <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{fileSize(result.sizeBytes)}</Text>
                      </View>
                      <StatusBadge text={result.reviewStatusName} tone={result.reviewStatus === 2 ? 'success' : result.reviewStatus === 3 ? 'danger' : 'warning'} />
                    </View>
                    <PrimaryButton
                      title={t('previewFile')}
                      variant="outline"
                      className="mt-3 min-h-[42px]"
                      onPress={() => router.push({ pathname: '/result-preview', params: { requestId, resultId: result.id } })}
                    />
                  </Surface>
                ))}
              </View>
            ) : null}

            {query.data.canUploadResult ? (
              <PrimaryButton
                title={t('uploadResult')}
                icon="cloud-upload-outline"
                onPress={() => router.push({ pathname: '/upload-result', params: { requestId } })}
              />
            ) : null}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
