import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, Screen, StatusBadge, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function DiagnosesScreen() {
  const { t } = useI18n();
  const query = usePagedQuery(['diagnoses'], (page) => emrService.diagnoses(page));
  return (
    <Screen scroll={false}>
      <AppHeader title={t('diagnoses')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface className="p-3">
              <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-clinical-50">
                  <Ionicons name="shield-checkmark-outline" size={22} color="#16876F" />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text className="flex-1 font-alexandria-semibold text-[13px] text-ink-primary">{item.name}</Text>
                    <StatusBadge text={item.isFinal ? t('final') : t('preliminary')} tone={item.isFinal ? 'success' : 'warning'} />
                  </View>
                  {item.icdCode ? <Text className="mt-1 font-alexandria-medium text-[12px] text-accent">{item.icdCode}</Text> : null}
                  <Text className="mt-2 font-alexandria text-[12px] text-ink-secondary">{item.doctorName} · {formatDate(item.visitDate)}</Text>
                </View>
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
