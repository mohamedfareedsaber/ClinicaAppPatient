import { Ionicons } from '@expo/vector-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { ApiError } from '@/api/errors';
import { profileService } from '@/api/services';
import { AppHeader, FormField, IconButton, InitialAvatar, PrimaryButton, Screen, StateView, Surface } from '@/components/ui';
import { developmentToolsEnabled } from '@/config/development';
import { useI18n } from '@/i18n';
import { formatDate, localizedName } from '@/lib/format';
import { queryClient } from '@/lib/query';
import { useSessionStore } from '@/store/session';

export default function ProfileScreen() {
  const { t, language, rtl } = useI18n();
  const stored = useSessionStore((state) => state.patient);
  const query = useQuery({ queryKey: ['profile'], queryFn: profileService.me });
  const profile = query.data ?? stored;
  const [mobile, setMobile] = useState(stored?.mobileNumber ?? '');
  const [email, setEmail] = useState(stored?.email ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [contactDirty, setContactDirty] = useState(false);
  const displayName = localizedName(profile?.nameAr, profile?.nameEn, language);

  useEffect(() => {
    if (!query.data || contactDirty) return;
    setMobile(query.data.mobileNumber ?? '');
    setEmail(query.data.email ?? '');
  }, [contactDirty, query.data]);

  const save = useMutation({
    mutationFn: () => profileService.update({ mobileNumber: mobile, email }),
    onSuccess: async (next) => {
      queryClient.setQueryData(['profile'], next);
      await useSessionStore.getState().setPatient(next);
      setFieldErrors({});
      setContactDirty(false);
    },
    onError: (error) => {
      if (!(error instanceof ApiError) || !error.fields) return;
      setFieldErrors(
        Object.fromEntries(error.fields.map((item) => [item.field, item.message]))
      );
    }
  });

  const validateAndSave = () => {
    const errors: Record<string, string> = {};
    if (mobile && !/^01\d{9}$/.test(mobile)) {
      errors.mobileNumber = t('mobileValidation');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.email = t('emailValidation');
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) save.mutate();
  };

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader
        title={t('profile')}
        subtitle={t('patientPortal')}
        back={false}
        right={<IconButton icon="settings-outline" label={t('settings')} variant="ghost" onPress={() => router.push('/settings')} />}
      />
      <StateView loading={query.isLoading && !profile} error={query.error} onRetry={() => void query.refetch()}>
        <View className="gap-3">
          <Surface className="relative overflow-hidden border-brand-900 bg-brand-900">
            <View className="absolute -right-16 -top-20 h-52 w-52 rounded-full border-[24px] border-white/5" />
            <View className="flex-row items-center gap-3">
              <InitialAvatar name={displayName} size={58} />
              <View className="flex-1">
                <Text className="font-alexandria-bold text-[17px] text-white">{displayName}</Text>
                <Text className="mt-1 font-alexandria text-[11px] text-white/65">{profile?.tenantName}</Text>
              </View>
            </View>
          </Surface>

          <Surface className="gap-3.5">
            {[
              [t('birthDate'), formatDate(profile?.birthDate)],
              [t('gender'), profile?.genderName ?? '—'],
              [t('nationality'), profile?.nationalityName ?? '—']
            ].map(([label, value], index) => (
              <View key={label}>
                <View className="flex-row items-center justify-between">
                  <Text className="font-alexandria text-[11px] text-ink-secondary">{label}</Text>
                  <Text className="font-alexandria-medium text-[12px] text-ink-primary">{value}</Text>
                </View>
                {index < 2 ? <View className="mt-3 h-px bg-line" /> : null}
              </View>
            ))}
          </Surface>

          <Text className="mt-1 font-alexandria-semibold text-[16px] text-ink-primary">{t('contactDetails')}</Text>
          <FormField
            label={t('mobile')}
            value={mobile}
            onChangeText={(value) => {
              setContactDirty(true);
              setMobile(value);
            }}
            keyboardType="phone-pad"
            icon="call-outline"
            error={fieldErrors.mobileNumber}
            maxLength={11}
          />
          <FormField
            label={t('email')}
            value={email}
            onChangeText={(value) => {
              setContactDirty(true);
              setEmail(value);
            }}
            keyboardType="email-address"
            icon="mail-outline"
            autoCapitalize="none"
            error={fieldErrors.email}
          />
          <Surface className="flex-row items-center gap-3 p-3">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-brand-50">
              <Ionicons name="location-outline" size={21} color="#2D7EC5" />
            </View>
            <View className="flex-1">
              <Text className="font-alexandria text-[12px] text-ink-secondary">{t('city')}</Text>
              <Text className="mt-1 font-alexandria-medium text-[12px] text-ink-primary">{profile?.cityName ?? '—'}</Text>
            </View>
          </Surface>
          <PrimaryButton title={t('save')} loading={save.isPending} onPress={validateAndSave} />

          {developmentToolsEnabled ? (
            <View className="mt-2 gap-2">
              <View className="flex-row items-center gap-2">
                <View className="h-2 w-2 rounded-full bg-warning" />
                <Text className="font-alexandria-semibold text-[11px] text-ink-muted">
                  {t('developmentOnly')}
                </Text>
              </View>
              <Surface
                className="border-brand-200 bg-brand-50 p-3.5"
                accessibilityLabel={t('apiRequests')}
                onPress={() => router.push('/developer/api-requests' as never)}>
                <View className="flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-brand-900">
                    <Ionicons name="git-network-outline" size={22} color="#7DE0FF" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[12px] text-ink-primary">
                      {t('developerTools')}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[10px] leading-5 text-ink-secondary">
                      {t('developerToolsBody')}
                    </Text>
                  </View>
                  <Ionicons
                    name={rtl ? 'chevron-back' : 'chevron-forward'}
                    size={18}
                    color="#2D7EC5"
                  />
                </View>
              </Surface>
            </View>
          ) : null}
        </View>
      </StateView>
    </Screen>
  );
}
