import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, PrimaryButton, Screen, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { deleteCachedFile, downloadAuthorizedFile, shareDownloadedFile } from '@/lib/files';
import { fileSize, formatDate } from '@/lib/format';

export default function AttachmentsScreen() {
  const { t } = useI18n();
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const query = usePagedQuery(['attachments'], (page) => emrService.attachments(page));
  const download = async (
    attachmentId: number,
    fileId: number,
    fileName: string,
    extension: string
  ) => {
    setDownloadingId(fileId);
    try {
      const file = await downloadAuthorizedFile(
        emrService.attachmentDownloadPath(attachmentId, fileId),
        fileName
      );
      try {
        await shareDownloadedFile(file.uri, extension === 'pdf' ? 'application/pdf' : undefined);
      } finally {
        deleteCachedFile(file.uri);
      }
    } catch (error) {
      Alert.alert(t('cannotOpenFile'), error instanceof Error ? error.message : t('error'));
    } finally {
      setDownloadingId(null);
    }
  };
  return (
    <Screen scroll={false}>
      <AppHeader title={t('attachments')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface>
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-50">
                  <Ionicons name="attach-outline" size={22} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{item.name}</Text>
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                    {formatDate(item.visitDate)} · {t('fileCount', { count: item.files.length })}
                  </Text>
                </View>
              </View>
              {item.files.map((file) => (
                <View key={file.id} className="mt-3 flex-row items-center gap-2 rounded-control bg-elevated p-2.5">
                  <Ionicons name="document-outline" size={19} color="#2D7EC5" />
                  <View className="flex-1">
                    <Text className="font-alexandria-medium text-[12px] text-ink-primary" numberOfLines={1}>{file.fileName}</Text>
                    <Text className="mt-0.5 font-alexandria text-[11px] text-ink-secondary">{fileSize(file.sizeBytes)}</Text>
                  </View>
                  <PrimaryButton
                    title={t('download')}
                    variant="outline"
                    className="min-h-[38px] px-3"
                    loading={downloadingId === file.id}
                    onPress={() =>
                      void download(item.id, file.id, file.fileName, file.extension)
                    }
                  />
                </View>
              ))}
            </Surface>
        )}
      />
    </Screen>
  );
}
