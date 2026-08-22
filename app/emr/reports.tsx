import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppIcon, type AppIconName } from "@/components/AppIcon";
import { AppHeader, Screen, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function ReportsScreen() {
  const { t, rtl } = useI18n();
  const query = usePagedQuery(['reports'], (page) => emrService.reports(page));
  return (
    <Screen scroll={false}>
      <AppHeader title={t('reports')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface className="p-3" onPress={() => router.push(`/emr/report/${item.id}`)}>
              <View className="flex-row items-center gap-3">
                <View className="h-12 w-10 items-center justify-center rounded-[10px] border border-brand-100 bg-brand-50">
                  <AppIcon name="file" size={22} />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[12px] text-ink-primary">{item.title}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{item.doctorName} · {formatDate(item.visitDate)}</Text>
                </View>
                <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} muted />
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
