import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/AppIcon';
import { useAppFeedback } from '@/components/AppFeedback';
import { BrandMark } from '@/components/BrandLoader';
import { PrimaryButton, Screen, Surface } from '@/components/ui';
import { doctorPortalEnabled } from '@/config/development';
import { doctorDemoCredentialsHint } from '@/doctor-demo/auth';
import { useI18n } from '@/i18n';
import { useDoctorSessionStore } from '@/store/doctor-session';
import { useAppTheme } from '@/theme';

export default function DoctorLoginScreen() {
  const { t } = useI18n();
  const theme = useAppTheme();
  const feedback = useAppFeedback();
  const login = useDoctorSessionStore((state) => state.login);
  const [username, setUsername] = useState('doctor');
  const [password, setPassword] = useState('123456');
  const [busy, setBusy] = useState(false);

  if (!doctorPortalEnabled) {
    return <Redirect href="/(auth)/login" />;
  }

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await login(username.trim(), password);
      if (!ok) {
        feedback.error(t('error'), t('doctorLoginFailed'));
        return;
      }
      router.replace('/(doctor-tabs)' as never);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <LinearGradient
        colors={
          theme.dark
            ? ['#03101C', '#06315B', '#042445']
            : ['#E8F3FC', '#F4F8FB', '#EEF6FF']
        }
        style={StyleSheet.absoluteFillObject}
      />
      <SafeAreaView className="flex-1">
        <Screen>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('backToPatientLogin')}
            onPress={() => router.back()}>
            <View className="mb-4 flex-row items-center gap-2 self-start rounded-full bg-surface px-3 py-2">
              <AppIcon name="arrowRight" size={16} />
              <Text className="font-alexandria-medium text-[12px] text-ink-secondary">
                {t('backToPatientLogin')}
              </Text>
            </View>
          </Pressable>

          <View className="items-center py-6">
            <BrandMark size={72} />
            <Text className="mt-4 font-alexandria-bold text-[24px] text-ink-primary">
              {t('doctorPortalTitle')}
            </Text>
            <Text className="mt-2 text-center font-alexandria text-[13px] leading-6 text-ink-secondary">
              {t('doctorPortalSubtitle')}
            </Text>
            <View className="mt-3 rounded-full bg-warning-50 px-3 py-1">
              <Text className="font-alexandria-semibold text-[11px] text-warning-700">
                {t('demoDataBadge')}
              </Text>
            </View>
          </View>

          <Surface className="gap-4 p-5">
            <View>
              <Text className="mb-2 font-alexandria-medium text-[12px] text-ink-secondary">
                {t('username')}
              </Text>
              <TextInput
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
                className="rounded-2xl border border-line/70 bg-elevated px-4 py-3.5 font-alexandria text-[14px] text-ink-primary"
                placeholder={t('username')}
              />
            </View>
            <View>
              <Text className="mb-2 font-alexandria-medium text-[12px] text-ink-secondary">
                {t('password')}
              </Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                className="rounded-2xl border border-line/70 bg-elevated px-4 py-3.5 font-alexandria text-[14px] text-ink-primary"
                placeholder={t('password')}
              />
            </View>
            <Text className="font-alexandria text-[11px] text-ink-muted">
              {t('doctorDemoHint', { credentials: doctorDemoCredentialsHint })}
            </Text>
            <PrimaryButton
              title={t('doctorLoginAction')}
              disabled={busy || !username.trim() || !password.trim()}
              onPress={() => void submit()}
            />
          </Surface>
        </Screen>
      </SafeAreaView>
    </View>
  );
}
