import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as ImageManipulator from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';

import { ApiError } from '@/api/errors';
import { emrService, resultsService } from '@/api/services';
import type { UploadAsset } from '@/api/types';
import { AppHeader, FormField, PrimaryButton, Screen, StateView, Surface } from '@/components/ui';
import { env } from '@/config/env';
import { useI18n } from '@/i18n';
import { deleteCachedFile } from '@/lib/files';
import { fileSize, formatDate } from '@/lib/format';
import { queryClient } from '@/lib/query';

export default function UploadResultScreen() {
  const { requestId: requestIdParam } = useLocalSearchParams<{ requestId: string }>();
  const requestId = Number(requestIdParam);
  const { t } = useI18n();
  const navigation = useNavigation();
  const [asset, setAsset] = useState<UploadAsset | null>(null);
  const [note, setNote] = useState('');
  const [progress, setProgress] = useState(0);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const request = useQuery({
    queryKey: ['medical-request', requestId],
    queryFn: () => emrService.request(requestId),
    enabled: Number.isFinite(requestId)
  });

  const upload = useMutation({
    mutationFn: async () => {
      if (!asset) throw new ApiError('FILE_REQUIRED', t('selectFileFirst'));
      setProgress(0);
      const created = await resultsService.upload(requestId, asset, note, setProgress);
      if (!created.id || created.medicalRequestId !== requestId) {
        throw new ApiError('INVALID_UPLOAD_RESPONSE', t('invalidUploadResponse'));
      }
      setProgress(1);
      return created;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['medical-request', requestId] }),
        queryClient.invalidateQueries({ queryKey: ['request-results', requestId] }),
        queryClient.invalidateQueries({ queryKey: ['pending-results'] }),
        queryClient.invalidateQueries({ queryKey: ['emr-summary'] })
      ]);
      router.replace(`/emr/request/${requestId}`);
    }
  });

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (event) => {
      if (!upload.isPending) return;
      event.preventDefault();
    });
    return unsubscribe;
  }, [navigation, upload.isPending]);

  useEffect(
    () => () => {
      deleteCachedFile(asset?.uri);
    },
    [asset?.uri]
  );

  const validate = (next: UploadAsset) => {
    const extension = next.name.split('.').pop()?.toLowerCase() ?? '';
    if (!(env.allowedUploadExtensions as readonly string[]).includes(extension)) {
      setSelectionError(t('fileTypeValidation'));
      return false;
    }
    if (next.size && next.size > env.maxUploadBytes) {
      setSelectionError(t('fileSizeValidation'));
      return false;
    }
    setSelectionError(null);
    setAsset(next);
    return true;
  };

  const pickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/jpeg', 'image/png'],
      copyToCacheDirectory: true,
      multiple: false
    });
    if (result.canceled) return;
    const picked = result.assets[0];
    if (!picked) return;
    const measuredSize = picked.size ?? new File(picked.uri).size;
    validate({
      uri: picked.uri,
      name: picked.name,
      mimeType: picked.mimeType ?? 'application/octet-stream',
      size: measuredSize
    });
  };

  const pickImage = async (camera: boolean) => {
    const permission = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setSelectionError(t('galleryPermission'));
      return;
    }
    const result = camera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (result.canceled) return;
    const picked = result.assets[0];
    if (!picked) return;
    const compressed = await ImageManipulator.manipulateAsync(
      picked.uri,
      [{ resize: { width: Math.min(picked.width, 1800) } }],
      { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
    );
    validate({
      uri: compressed.uri,
      name: picked.fileName?.replace(/\.[^.]+$/, '.jpg') ?? `result-${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      size: new File(compressed.uri).size
    });
  };

  const isImage = asset?.mimeType.startsWith('image/');

  return (
    <Screen>
      <AppHeader title={t('uploadResult')} subtitle={t('secureUpload')} back={!upload.isPending} />
      <StateView loading={request.isLoading} error={request.error} onRetry={() => void request.refetch()}>
        <View className="gap-3">
          {request.data ? (
            <Surface className="relative overflow-hidden border-brand-900 bg-brand-900 p-4">
              <View className="absolute -right-14 -top-16 h-44 w-44 rounded-full border-[20px] border-white/5" />
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-white/10">
                  <Ionicons name="flask-outline" size={23} color="#FFFFFF" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[14px] text-white">{request.data.typeName}</Text>
                  <Text className="mt-1 font-alexandria text-[10px] text-white/65">
                    {request.data.doctorName} · {formatDate(request.data.visitDate)}
                  </Text>
                  <Text className="mt-2 font-alexandria text-[11px] leading-5 text-white/75" numberOfLines={2}>
                    {request.data.itemNames.join('، ')}
                  </Text>
                </View>
              </View>
            </Surface>
          ) : null}

          <Surface className="p-2">
            <View className="flex-row">
            {[
              { label: t('camera'), icon: 'camera-outline' as const, action: () => void pickImage(true) },
              { label: t('gallery'), icon: 'images-outline' as const, action: () => void pickImage(false) },
              { label: t('file'), icon: 'document-outline' as const, action: () => void pickDocument() }
            ].map((item) => (
              <Pressable
                key={item.label}
                disabled={upload.isPending}
                onPress={item.action}
                className="min-h-[112px] flex-1 items-center justify-center rounded-[20px] px-2">
                <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-brand-50">
                  <Ionicons name={item.icon} size={23} color="#2D7EC5" />
                </View>
                <Text className="mt-3 text-center font-alexandria-medium text-[10px] text-ink-primary">{item.label}</Text>
              </Pressable>
            ))}
            </View>
          </Surface>

          {asset ? (
            <Surface className="overflow-hidden p-0">
              {isImage ? <Image source={{ uri: asset.uri }} className="h-[250px] w-full bg-elevated" resizeMode="contain" /> : null}
              <View className="flex-row items-center gap-3 p-3">
                <View className="h-12 w-10 items-center justify-center rounded-[12px] border border-brand-100 bg-brand-50">
                  <Ionicons name="document-outline" size={22} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[11px] text-ink-primary" numberOfLines={1}>{asset.name}</Text>
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{fileSize(asset.size)}</Text>
                </View>
                <Pressable disabled={upload.isPending} className="h-10 w-10 items-center justify-center rounded-[14px] bg-red-50" onPress={() => setAsset(null)}>
                  <Ionicons name="trash-outline" size={19} color="#E25568" />
                </Pressable>
              </View>
            </Surface>
          ) : (
            <Surface className="border-dashed bg-elevated">
              <View className="flex-row items-center gap-3">
                <Ionicons name="cloud-upload-outline" size={25} color="#8096AA" />
                <Text className="flex-1 font-alexandria-medium text-[12px] text-ink-secondary">{t('selectFileFirst')}</Text>
              </View>
            </Surface>
          )}

          {selectionError ? <Text className="font-alexandria text-[11px] text-danger">{selectionError}</Text> : null}
          {asset ? <FormField label={t('clinicNote')} value={note} onChangeText={setNote} maxLength={300} multiline numberOfLines={3} /> : null}

          {upload.isPending ? (
            <Surface className="border-brand-200 bg-brand-50">
              <View className="flex-row items-center justify-between">
                <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{t('uploadProgress')}</Text>
                <Text className="font-alexandria-bold text-[12px] text-accent">{Math.round(progress * 100)}%</Text>
              </View>
              <View className="mt-3 h-2 overflow-hidden rounded-full bg-surface">
                <View className="h-full rounded-full bg-brand-600" style={{ width: `${Math.max(4, progress * 100)}%` }} />
              </View>
              <Text className="mt-2 font-alexandria text-[12px] text-ink-secondary">
                {progress >= 0.95 ? t('uploadAwaitingServer') : t('doNotClose')}
              </Text>
            </Surface>
          ) : null}

          {upload.error ? <Text className="font-alexandria-medium text-[11px] text-danger">{upload.error.message}</Text> : null}
          <PrimaryButton
            title={t('upload')}
            icon="cloud-upload-outline"
            disabled={!asset || request.data?.canUploadResult === false}
            loading={upload.isPending}
            onPress={() => upload.mutate()}
          />
        </View>
      </StateView>
    </Screen>
  );
}
