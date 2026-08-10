import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { useRuntimeStore } from '@/store/runtime';

export default function UpdateRequiredScreen() {
  const { t } = useI18n();
  const minimumVersion = useRuntimeStore((state) => state.minimumAppVersion);

  return (
    <SafeAreaView className="flex-1 bg-canvas px-6" edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center">
        <View className="absolute -right-28 -top-20 h-80 w-80 rounded-full bg-brand-100/55" />
        <View className="h-24 w-24 items-center justify-center rounded-[32px] bg-brand-900">
          <Ionicons name="cloud-download-outline" size={44} color="#FFFFFF" />
        </View>
        <Text className="mt-8 text-center font-alexandria-bold text-[25px] text-ink-primary">
          {t('updateRequired')}
        </Text>
        <Text className="mt-3 max-w-[330px] text-center font-alexandria text-[13px] leading-7 text-ink-secondary">
          {t('updateRequiredBody')}
        </Text>
        {minimumVersion ? (
          <View className="mt-6 rounded-[16px] border border-brand-100 bg-brand-50 px-4 py-3">
            <Text className="font-alexandria-medium text-[12px] text-brand-800">
              {t('minimumVersion', { version: minimumVersion })}
            </Text>
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
