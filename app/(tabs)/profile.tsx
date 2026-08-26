import { useMutation, useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { ApiError } from '@/api/errors';
import { profileService } from '@/api/services';
import { AppIcon } from "@/components/AppIcon";
import { AppHeader, ClinicHero, FormField, IconButton, InitialAvatar, PrimaryButton, Screen, StateView, Surface } from '@/components/ui';
import { developmentToolsEnabled } from '@/config/development';
import { useI18n } from '@/i18n';
import { formatDate, localizedName } from '@/lib/format';
import { queryClient } from '@/lib/query';
import { useSessionStore } from '@/store/session';
import { MA3N, useAppTheme } from '@/theme';

export default function ProfileScreen() {
  const { t, language, rtl } = useI18n();
  const theme = useAppTheme();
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
        right={<IconButton icon="settings" label={t('settings')} onPress={() => router.push('/settings')} />}
      />
      <StateView loading={query.isLoading && !profile} error={query.error && !profile ? query.error : undefined} onRetry={() => void query.refetch()}>
        <View className="gap-5">
          <ClinicHero className="p-5">
            <View className="items-center">
              <View className="rounded-full border-2 border-white/30 p-1">
                <InitialAvatar name={displayName} size={76} />
              </View>
              <Text className="mt-4 text-center font-alexandria-medium text-micro uppercase tracking-wide text-white/70">
                {t('patientPortal')}
              </Text>
              <Text className="mt-1.5 text-center font-alexandria-bold text-[22px] leading-7 text-white" numberOfLines={2}>
                {displayName}
              </Text>
              <Text className="mt-1.5 text-center font-alexandria text-caption text-white/75" numberOfLines={1}>
                {profile?.tenantName}
              </Text>
            </View>
          </ClinicHero>

          {/* Soft glass info rows */}
          <Surface className="gap-0 p-2">
            {[
              [t('birthDate'), formatDate(profile?.birthDate)],
              [t('gender'), profile?.genderName ?? '—'],
              [t('nationality'), profile?.nationalityName ?? '—']
            ].map(([label, value], index) => (
              <View key={label}>
                <View className="flex-row items-center justify-between rounded-[18px] px-3.5 py-3.5">
                  <Text className="font-alexandria-medium text-[13px] text-ink-secondary">{label}</Text>
                  <Text className="font-alexandria-bold text-[14px] text-ink-primary">{value}</Text>
                </View>
                {index < 2 ? (
                  <View
                    className="mx-3.5 h-px"
                    style={{
                      backgroundColor: theme.dark
                        ? 'rgba(75,175,212,0.12)'
                        : 'rgba(220,230,238,0.7)'
                    }}
                  />
                ) : null}
              </View>
            ))}
          </Surface>

          <Text className="font-alexandria-bold text-headline text-ink-primary">{t('contactDetails')}</Text>
          <FormField
            label={t('mobile')}
            value={mobile}
            onChangeText={(value) => {
              setContactDirty(true);
              setMobile(value);
            }}
            keyboardType="phone-pad"
            icon="phone"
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
            icon="mail"
            autoCapitalize="none"
            error={fieldErrors.email}
          />
          <Surface className="flex-row items-center gap-3.5 p-4">
            <View
              className="h-12 w-12 items-center justify-center rounded-full"
              style={{
                backgroundColor: theme.dark ? 'rgba(23,128,176,0.22)' : MA3N.soft,
                borderWidth: 1,
                borderColor: theme.dark ? 'rgba(75,175,212,0.2)' : 'rgba(23,128,176,0.14)'
              }}>
              <AppIcon name="mapPin" size={21} />
            </View>
            <View className="flex-1">
              <Text className="font-alexandria text-[12px] text-ink-secondary">{t('city')}</Text>
              <Text className="mt-1 font-alexandria-medium text-[13px] text-ink-primary">{profile?.cityName ?? '—'}</Text>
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
                className="p-4"
                accessibilityLabel={t('apiRequests')}
                onPress={() => router.push('/developer/api-requests' as never)}>
                <View className="flex-row items-center gap-3.5">
                  <View
                    className="h-12 w-12 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: theme.dark ? 'rgba(23,128,176,0.22)' : MA3N.soft
                    }}>
                    <AppIcon name="gitBranch" size={22} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[12px] text-ink-primary">
                      {t('developerTools')}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[10px] leading-5 text-ink-secondary">
                      {t('developerToolsBody')}
                    </Text>
                  </View>
                  <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} />
                </View>
              </Surface>
            </View>
          ) : null}
        </View>
      </StateView>
    </Screen>
  );
}
