import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';

import { emrService, resultsService } from '@/api/services';
import { AppHeader, PrimaryButton, Screen, StateView, StatusBadge, Surface, TimelineStep } from '@/components/ui';
import { useI18n } from '@/i18n';
import { deleteCachedFile, downloadAuthorizedFile, shareDownloadedFile } from '@/lib/files';
import { fileSize, formatDate } from '@/lib/format';
import { queryClient } from '@/lib/query';

export default function ResultPreviewScreen() {
  const params = useLocalSearchParams<{ requestId: string; resultId: string }>();
  const requestId = Number(params.requestId);
  const resultId = Number(params.resultId);
  const { t } = useI18n();
  const [opening, setOpening] = useState(false);
  const request = useQuery({
    queryKey: ['medical-request', requestId],
    queryFn: () => emrService.request(requestId),
    enabled: Number.isFinite(requestId)
  });
  const results = useQuery({
    queryKey: ['request-results', requestId],
    queryFn: () => resultsService.list(requestId),
    enabled: Number.isFinite(requestId)
  });
  const result = results.data?.find((item) => item.id === resultId);
  const isImage = result ? ['jpg', 'jpeg', 'png'].includes(result.extension.replace('.', '').toLowerCase()) : false;
  const imageFile = useQuery({
    queryKey: ['result-file', requestId, resultId],
    queryFn: () =>
      downloadAuthorizedFile(
        resultsService.downloadPath(requestId, resultId),
        result!.fileName
      ),
    enabled: Boolean(result && isImage),
    staleTime: Infinity
  });
  const remove = useMutation({
    mutationFn: () => resultsService.delete(requestId, resultId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['medical-request', requestId] }),
        queryClient.invalidateQueries({ queryKey: ['request-results', requestId] })
      ]);
      router.back();
    }
  });

  useEffect(
    () => () => {
      deleteCachedFile(imageFile.data?.uri);
    },
    [imageFile.data?.uri]
  );

  const openFile = async () => {
    if (!result) return;
    setOpening(true);
    try {
      const file =
        imageFile.data ??
        (await downloadAuthorizedFile(
          resultsService.downloadPath(requestId, resultId),
          result.fileName
        ));
      const isTransientDownload = file.uri !== imageFile.data?.uri;
      try {
        await shareDownloadedFile(
          file.uri,
          result.extension.replace('.', '').toLowerCase() === 'pdf'
            ? 'application/pdf'
            : undefined
        );
      } finally {
        if (isTransientDownload) deleteCachedFile(file.uri);
      }
    } catch (error) {
      Alert.alert(t('cannotOpenFile'), error instanceof Error ? error.message : t('error'));
    } finally {
      setOpening(false);
    }
  };

  return (
    <Screen>
      <AppHeader title={t('previewFile')} subtitle={request.data?.typeName} />
      <StateView
        loading={request.isLoading || results.isLoading}
        error={request.error ?? results.error}
        onRetry={() => {
          void request.refetch();
          void results.refetch();
        }}>
        {result ? (
          <View className="gap-3">
            <Surface className="relative overflow-hidden border-brand-100 bg-brand-50 p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-surface">
                  <Ionicons name="flask-outline" size={23} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{request.data?.typeName}</Text>
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{result.fileName}</Text>
                </View>
                <StatusBadge text={result.reviewStatusName} tone={result.reviewStatus === 2 ? 'success' : result.reviewStatus === 3 ? 'danger' : 'warning'} />
              </View>
            </Surface>

            {isImage ? (
              <Surface className="overflow-hidden p-2">
                {imageFile.data ? (
                  <Image
                    source={{ uri: imageFile.data.uri }}
                    className="h-[360px] w-full rounded-control bg-elevated"
                    resizeMode="contain"
                  />
                ) : (
                  <View className="h-[360px] items-center justify-center rounded-[20px] bg-brand-50">
                    <Ionicons name="image-outline" size={38} color="#2D7EC5" />
                    <Text className="mt-3 font-alexandria-medium text-[12px] text-ink-secondary">
                      {imageFile.isError ? t('previewLoadFailed') : t('previewPreparing')}
                    </Text>
                  </View>
                )}
              </Surface>
            ) : (
              <Surface>
                <View className="flex-row items-center gap-3">
                  <View className="h-16 w-12 items-center justify-center rounded-[10px] border border-brand-100 bg-brand-50">
                    <Ionicons name="document-text-outline" size={27} color="#2D7EC5" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[12px] text-ink-primary" numberOfLines={2}>{result.fileName}</Text>
                    <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{fileSize(result.sizeBytes)}</Text>
                  </View>
                </View>
                <PrimaryButton
                  title={t('previewFile')}
                  variant="outline"
                  className="mt-3"
                  loading={opening}
                  onPress={() => void openFile()}
                />
              </Surface>
            )}

            <Surface>
              <TimelineStep title={t('patientUploaded')} subtitle={formatDate(result.uploadedAt)} done />
              <TimelineStep title={t('clinicReviewed')} subtitle={result.reviewNote || (result.reviewStatus === 2 ? t('resultReviewed') : t('awaitingReview'))} done={result.reviewStatus === 2} last />
            </Surface>

            {result.reviewNote ? (
              <Surface className="bg-brand-50">
                <Text className="font-alexandria text-[11px] leading-5 text-ink-secondary">{result.reviewNote}</Text>
              </Surface>
            ) : null}

            <View className="flex-row gap-2">
              <PrimaryButton
                title={t('download')}
                variant="outline"
                className="flex-1"
                loading={opening}
                onPress={() => void openFile()}
              />
              {result.canDelete ? (
                <PrimaryButton title={t('delete')} variant="danger" className="flex-1" loading={remove.isPending} onPress={() => remove.mutate()} />
              ) : null}
            </View>
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}
