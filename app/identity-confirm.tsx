import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { authService } from '@/api/services';
import { useAppFeedback } from '@/components/AppFeedback';
import { AppIcon } from "@/components/AppIcon";
import { BrandMark } from '@/components/BrandLoader';
import { InitialAvatar, PrimaryButton, Screen, Surface } from '@/components/ui';
import { useI18n } from '@/i18n';
import { localizedName } from '@/lib/format';
import { useSessionStore } from '@/store/session';

export default function IdentityConfirmationScreen() {
  const { t, language } = useI18n();
  const feedback = useAppFeedback();
  const patient = useSessionStore((state) => state.patient);
  const confirmIdentity = useSessionStore((state) => state.confirmIdentity);
  const clearSession = useSessionStore((state) => state.clearSession);
  const [busy, setBusy] = useState(false);
  const patientName = localizedName(patient?.nameAr, patient?.nameEn, language);

  const confirm = async () => {
    setBusy(true);
    try {
      await confirmIdentity();
      router.replace('/(tabs)');
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    setBusy(true);
    try {
      await authService.unbind();
    } catch {
      // The local session still has to be removed if the server is temporarily unavailable.
    } finally {
      await clearSession();
      setBusy(false);
      router.replace('/(auth)/login');
    }
  };

  return (
    <Screen contentClassName="min-h-full justify-between">
      <View>
        <View className="flex-row items-center gap-2 py-3">
          <BrandMark size={56} radius={18} />
          <View>
            <Text className="font-alexandria-bold text-[15px] text-ink-primary">{t('appName')}</Text>
            <Text className="font-alexandria text-[12px] text-ink-secondary">{t('identityConfirmation')}</Text>
          </View>
        </View>

        <View className="mt-9 items-center">
          <View className="h-24 w-24 items-center justify-center rounded-full border-8 border-brand-50 bg-surface">
            <InitialAvatar name={patientName} size={76} />
          </View>
          <View className="mt-5 rounded-full border border-clinical-100 bg-clinical-50 px-4 py-2">
            <View className="flex-row items-center gap-2">
              <AppIcon name="shield" size={17} tone="success" />
              <Text className="font-alexandria-semibold text-[12px] text-clinical-700">
                {t('secureEncrypted')}
              </Text>
            </View>
          </View>
          <Text className="mt-6 text-center font-alexandria-bold text-[25px] leading-10 text-ink-primary">
            {t('isThisYourFile')}
          </Text>
          <Text className="mt-3 text-center font-alexandria text-[13px] leading-6 text-ink-secondary">
            {t('identityBody')}
          </Text>
        </View>

        <Surface className="mt-7 border-brand-200 bg-brand-50">
          <View className="flex-row items-center gap-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-surface">
              <AppIcon name="user" size={24} />
            </View>
            <View className="flex-1">
              <Text className="font-alexandria-bold text-[17px] text-ink-primary">
                {patientName}
              </Text>
              <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                {patient?.tenantName || t('patientFile')}
              </Text>
            </View>
          </View>
        </Surface>
      </View>

      <View className="gap-3 pb-3">
        <PrimaryButton
          title={t('confirmMyFile')}
          icon="checkCircle"
          loading={busy}
          onPress={() => void confirm()}
        />
        <PrimaryButton
          title={t('rejectMyFile')}
          variant="outline"
          disabled={busy}
          onPress={() =>
            void feedback.confirm({
              title: t('unlinkTitle'),
              message: t('unlinkBody'),
              confirmLabel: t('unlink'),
              cancelLabel: t('back'),
              destructive: true
            }).then((ok) => {
              if (ok) void reject();
            })
          }
        />
      </View>
    </Screen>
  );
}
