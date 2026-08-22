import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { AppHeader, PrimaryButton, Screen, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { localizedName } from '@/lib/format';
import { useDoctorDemoStore } from '@/doctor-demo/store';
import { useDoctorSessionStore } from '@/store/doctor-session';

export default function DoctorProfileScreen() {
  const { t, language } = useI18n();
  const profile = useDoctorSessionStore((state) => state.profile);
  const logout = useDoctorSessionStore((state) => state.logout);
  const resetDemo = useDoctorDemoStore((state) => state.reset);

  const signOut = async () => {
    resetDemo();
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <Screen>
      <AppHeader title={t('account')} />
      <Surface className="gap-2 p-5">
        <Text className="font-alexandria-bold text-[18px] text-ink-primary">
          {localizedName(profile?.nameAr, profile?.nameEn, language)}
        </Text>
        <Text className="font-alexandria text-[13px] text-ink-secondary">{profile?.specialtyName}</Text>
        <Text className="font-alexandria text-[13px] text-ink-secondary">{profile?.branchName}</Text>
        <Text className="mt-2 font-alexandria text-[12px] text-ink-muted">@{profile?.username}</Text>
      </Surface>

      <View className="mt-4 rounded-[20px] border border-warning-100 bg-warning-50 p-4">
        <Text className="font-alexandria-semibold text-[13px] text-warning-700">{t('demoDataBadge')}</Text>
        <Text className="mt-2 font-alexandria text-[12px] leading-6 text-ink-secondary">
          {t('doctorDemoProfileNote')}
        </Text>
      </View>

      <View className="mt-6">
        <PrimaryButton title={t('doctorLogout')} variant="outline" onPress={() => void signOut()} />
      </View>
    </Screen>
  );
}
