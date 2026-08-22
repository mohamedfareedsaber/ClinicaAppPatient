import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Switch, Text, View } from 'react-native';

import { authService } from '@/api/services';
import { useAppFeedback } from '@/components/AppFeedback';
import { AppIcon } from "@/components/AppIcon";
import { AppHeader, PrimaryButton, Screen, SegmentedControl, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { enablePushNotifications, getNotificationPermissionState } from '@/lib/push';
import { useSessionStore } from '@/store/session';
import { useAppTheme } from '@/theme';

export default function SettingsScreen() {
  const { t, language } = useI18n();
  const appTheme = useAppTheme();
  const feedback = useAppFeedback();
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
      const open = await feedback.confirm({
        title: t('disableNotifications'),
        message: t('disableNotificationsBody'),
        confirmLabel: t('openSettings'),
        cancelLabel: t('back')
      });
      if (open) void Linking.openSettings();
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
          <SegmentedControl
            className="mt-3 mb-0"
            value={theme}
            options={[
              { value: 'system', label: t('themeSystem'), icon: 'monitor' },
              { value: 'light', label: t('themeLight'), icon: 'sun' },
              { value: 'dark', label: t('themeDark'), icon: 'moon' }
            ]}
            onChange={(next) => void setTheme(next)}
          />
        </Surface>

        <Surface>
          <Text className="font-alexandria-semibold text-[14px] text-ink-primary">{t('language')}</Text>
          <SegmentedControl
            className="mt-3 mb-0"
            value={language}
            options={[
              { value: 'ar', label: t('arabic') },
              { value: 'en', label: t('english') }
            ]}
            onChange={(next) => void setLanguage(next)}
          />
        </Surface>

        <Surface>
          <View className="flex-row items-center gap-3">
            <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-50">
              <AppIcon name="bell" size={22} color={appTheme.colors.icon} />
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
            <PrimaryButton title={t('openSettings')} variant="outline" containerStyle={{ marginTop: 12 }} onPress={() => void Linking.openSettings()} />
          ) : null}
          {pushError ? (
            <View className="mt-3 rounded-[14px] border border-danger-100 bg-danger-50 p-3">
              <Text className="font-alexandria text-[11px] leading-5 text-danger">
                {t(pushError === 'build' ? 'notificationsBuildRequired' : 'notificationRegistrationFailed')}
              </Text>
            </View>
          ) : null}
        </Surface>

        <Surface className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-brand-50">
            <AppIcon name="shield" size={24} color={appTheme.colors.icon} />
          </View>
          <View className="flex-1">
            <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{t('appName')}</Text>
            <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
              {t('versionLabel', { version: '1.0.0' })}
            </Text>
          </View>
        </Surface>

        <Surface className="border-danger-100 bg-danger-50">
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
              void feedback.confirm({
                title: t('unbindDevice'),
                message: t('unbindConfirm'),
                confirmLabel: t('unbindDevice'),
                cancelLabel: t('back'),
                destructive: true
              }).then((ok) => {
                if (ok) void unbind();
              })
            }
          />
        </Surface>
      </View>
    </Screen>
  );
}
