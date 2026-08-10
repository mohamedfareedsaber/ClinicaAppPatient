import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, Switch, Text, View } from 'react-native';

import { authService } from '@/api/services';
import { AppHeader, PrimaryButton, Screen, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { enablePushNotifications, getNotificationPermissionState } from '@/lib/push';
import { useSessionStore } from '@/store/session';
import { useAppTheme } from '@/theme';

export default function SettingsScreen() {
  const { t, language } = useI18n();
  const appTheme = useAppTheme();
  const setLanguage = useSessionStore((state) => state.setLanguage);
  const theme = useSessionStore((state) => state.theme);
  const setTheme = useSessionStore((state) => state.setTheme);
  const notificationsEnabled = useSessionStore((state) => state.notificationsEnabled);
  const setNotificationsEnabled = useSessionStore((state) => state.setNotificationsEnabled);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [pushSupported, setPushSupported] = useState(true);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushError, setPushError] = useState<'build' | 'registration' | null>(null);
  const [unbinding, setUnbinding] = useState(false);

  useEffect(() => {
    const syncPermission = async () => {
      try {
        const permission = await getNotificationPermissionState();
        setPushSupported(permission.supported);
        setPermissionDenied(permission.permanentlyDenied);
        setPushError(permission.supported ? null : 'build');
        if (permission.supported) {
          await setNotificationsEnabled(permission.enabled);
        }
      } catch {
        setPushError('registration');
      }
    };
    void syncPermission();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPermission();
    });
    return () => subscription.remove();
  }, [setNotificationsEnabled]);

  const toggleNotifications = async (enabled: boolean) => {
    if (enabled) {
      setPushBusy(true);
      setPushError(null);
      try {
        const result = await enablePushNotifications();
        setPushSupported(!result.requiresDevelopmentBuild);
        setPermissionDenied(!result.permissionGranted && !result.requiresDevelopmentBuild);
        if (result.requiresDevelopmentBuild) {
          setPushError('build');
        } else if (!result.tokenRegistered) {
          setPushError('registration');
        }
      } catch {
        setPushError('registration');
      } finally {
        setPushBusy(false);
      }
      return;
    } else {
      Alert.alert(
        t('disableNotifications'),
        t('disableNotificationsBody'),
        [
          { text: t('back'), style: 'cancel' },
          { text: t('openSettings'), onPress: () => void Linking.openSettings() }
        ]
      );
    }
  };

  const unbind = async () => {
    setUnbinding(true);
    try {
      await authService.unbind();
      await clearSession();
      router.replace('/(auth)/login');
    } finally {
      setUnbinding(false);
    }
  };

  return (
    <Screen>
      <AppHeader title={t('settings')} subtitle={t('patientPortal')} />
      <View className="gap-4">
        <Surface>
          <Text className="font-alexandria-semibold text-[14px] text-ink-primary">
            {t('appearance')}
          </Text>
          <View className="mt-3 flex-row rounded-[18px] bg-muted p-1.5">
            {[
              { value: 'system' as const, label: t('themeSystem'), icon: 'phone-portrait-outline' as const },
              { value: 'light' as const, label: t('themeLight'), icon: 'sunny-outline' as const },
              { value: 'dark' as const, label: t('themeDark'), icon: 'moon-outline' as const }
            ].map((item) => {
              const selected = theme === item.value;
              return (
                <Pressable
                  key={item.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  className={`min-h-[48px] flex-1 flex-row items-center justify-center gap-1.5 rounded-[14px] ${
                    selected ? 'bg-brand-900' : 'bg-transparent'
                  }`}
                  onPress={() => void setTheme(item.value)}>
                  <Ionicons
                    name={item.icon}
                    size={16}
                    color={selected ? '#FFFFFF' : appTheme.colors.iconMuted}
                  />
                  <Text
                    className={`font-alexandria-semibold text-[11px] ${
                      selected ? 'text-white' : 'text-ink-muted'
                    }`}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Surface>

        <Surface>
          <Text className="font-alexandria-semibold text-[14px] text-ink-primary">{t('language')}</Text>
          <View className="mt-3 flex-row rounded-[18px] bg-muted p-1.5">
            {[{ value: 'ar' as const, label: t('arabic') }, { value: 'en' as const, label: t('english') }].map((item) => (
              <Pressable
                key={item.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: language === item.value }}
                className={`min-h-[48px] flex-1 items-center justify-center rounded-[14px] ${language === item.value ? 'bg-brand-900' : 'bg-transparent'}`}
                onPress={() => void setLanguage(item.value)}>
                <Text className={`font-alexandria-semibold text-[11px] ${language === item.value ? 'text-white' : 'text-ink-muted'}`}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </Surface>

        <Surface>
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-brand-50">
              <Ionicons name="notifications-outline" size={22} color={appTheme.colors.icon} />
            </View>
            <View className="flex-1">
              <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{t('enableNotifications')}</Text>
              <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                {!pushSupported
                  ? t('notificationsBuildRequired')
                  : notificationsEnabled
                    ? t('notificationsOn')
                    : t('notificationsOff')}
              </Text>
            </View>
            <Switch
              value={pushSupported && notificationsEnabled}
              disabled={!pushSupported || pushBusy}
              onValueChange={(value) => void toggleNotifications(value)}
              trackColor={{
                false: appTheme.dark ? '#26435D' : '#D9E6F0',
                true: appTheme.dark ? '#2366A2' : '#A7D8F7'
              }}
              thumbColor={pushSupported && notificationsEnabled ? appTheme.colors.brand : appTheme.colors.surface}
            />
          </View>
          {permissionDenied ? (
            <PrimaryButton title={t('openSettings')} variant="outline" className="mt-3" onPress={() => void Linking.openSettings()} />
          ) : null}
          {pushError ? (
            <View className="mt-3 rounded-[14px] border border-red-100 bg-red-50 p-3">
              <Text className="font-alexandria text-[11px] leading-5 text-danger">
                {t(pushError === 'build' ? 'notificationsBuildRequired' : 'notificationRegistrationFailed')}
              </Text>
            </View>
          ) : null}
        </Surface>

        <Surface className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-brand-50">
            <Ionicons name="shield-checkmark-outline" size={24} color={appTheme.colors.icon} />
          </View>
          <View className="flex-1">
            <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{t('appName')}</Text>
            <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
              {t('versionLabel', { version: '1.0.0' })}
            </Text>
          </View>
        </Surface>

        <Surface className="border-red-100 bg-red-50">
          <Text className="font-alexandria-semibold text-[13px] text-danger">{t('unbindDevice')}</Text>
          <Text className="mt-2 font-alexandria text-[12px] leading-5 text-ink-secondary">
            {t('unbindBody')}
          </Text>
          <PrimaryButton
            title={t('unbindDevice')}
            variant="danger"
            className="mt-3"
            loading={unbinding}
            onPress={() =>
              Alert.alert(t('unbindDevice'), t('unbindConfirm'), [
                { text: t('back'), style: 'cancel' },
                { text: t('unbindDevice'), style: 'destructive', onPress: () => void unbind() }
              ])
            }
          />
        </Surface>
      </View>
    </Screen>
  );
}
