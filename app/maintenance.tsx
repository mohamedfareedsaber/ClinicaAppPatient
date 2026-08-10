import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/ui';
import { useI18n } from '@/i18n';
import { queryClient } from '@/lib/query';
import { useRuntimeStore } from '@/store/runtime';

export default function MaintenanceScreen() {
  const { t } = useI18n();
  const clearMaintenance = useRuntimeStore((state) => state.clearMaintenance);

  const retry = async () => {
    clearMaintenance();
    await queryClient.invalidateQueries();
    router.replace('/');
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas px-6" edges={['top', 'bottom']}>
      <View className="flex-1 items-center justify-center">
        <View className="absolute -left-28 -top-20 h-80 w-80 rounded-full bg-clinical-100/50" />
        <View className="h-24 w-24 items-center justify-center rounded-[32px] bg-clinical-600">
          <Ionicons name="medical-outline" size={44} color="#FFFFFF" />
        </View>
        <Text className="mt-8 text-center font-alexandria-bold text-[25px] text-ink-primary">
          {t('maintenanceTitle')}
        </Text>
        <Text className="mt-3 max-w-[330px] text-center font-alexandria text-[13px] leading-7 text-ink-secondary">
          {t('maintenanceBody')}
        </Text>
        <PrimaryButton title={t('tryAgainNow')} className="mt-8 w-full" onPress={() => void retry()} />
      </View>
    </SafeAreaView>
  );
}
