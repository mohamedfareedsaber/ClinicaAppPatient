import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, Screen, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function PrescriptionsScreen() {
  const { t, rtl } = useI18n();
  const query = usePagedQuery(['prescriptions'], (page) => emrService.prescriptions(page));
  return (
    <Screen scroll={false}>
      <AppHeader title={t('prescriptions')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface className="p-3" onPress={() => router.push(`/emr/prescription/${item.id}`)}>
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-clinical-50">
                  <Ionicons name="medical-outline" size={22} color="#16876F" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.doctorName}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                    {formatDate(item.visitDate)} · {t('medicineCount', { count: item.medicinesCount })}
                  </Text>
                </View>
                <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color="#8096AA" />
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
