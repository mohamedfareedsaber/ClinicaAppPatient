import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, Screen, StatusBadge, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function FollowUpsScreen() {
  const { t } = useI18n();
  const query = usePagedQuery(['follow-ups'], (page) => emrService.followUps(page));
  return (
    <Screen scroll={false}>
      <AppHeader title={t('followUps')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface>
              <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-50">
                  <Ionicons name="calendar-number-outline" size={22} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text className="flex-1 font-alexandria-semibold text-[12px] text-ink-primary">{item.doctorName}</Text>
                    <StatusBadge text={item.isDue ? t('due') : t('future')} tone={item.isDue ? 'warning' : 'info'} />
                  </View>
                  <Text className="mt-1 font-alexandria-medium text-[11px] text-accent">{formatDate(item.followUpDate)}</Text>
                  <Text className="mt-2 font-alexandria text-[11px] leading-5 text-ink-secondary">{item.followUpText}</Text>
                </View>
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
