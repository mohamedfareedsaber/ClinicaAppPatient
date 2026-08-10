import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, Screen, StatusBadge, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function VisitsScreen() {
  const { t } = useI18n();
  const query = usePagedQuery(['visits'], (page) => emrService.visits(page));

  return (
    <Screen scroll={false}>
      <AppHeader title={t('visits')} subtitle={t('medicalTimeline')} />
      <PagedFlatList
        query={query}
        keyExtractor={(visit) => String(visit.id)}
        renderItem={({ item: visit, index }) => (
            <View className="flex-row">
              <View className="w-9 items-center">
                <View className="mt-5 h-4 w-4 items-center justify-center rounded-full border-2 border-brand-600 bg-surface">
                  <View className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                </View>
                {index < query.items.length - 1 ? <View className="w-0.5 flex-1 bg-brand-200" /> : null}
              </View>
              <View className="mb-3 flex-1">
                <Surface className="p-3" onPress={() => router.push(`/emr/visit/${visit.id}`)}>
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1">
                      <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{visit.doctorName}</Text>
                      <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{visit.specialtyName}</Text>
                    </View>
                    <StatusBadge text={visit.statusName} tone={visit.status === 4 ? 'success' : 'info'} />
                  </View>
                  <View className="mt-3 flex-row items-center gap-4 border-t border-line pt-3">
                    <View className="flex-row items-center gap-1.5">
                      <Ionicons name="calendar-outline" size={14} color="#71889D" />
                      <Text className="font-alexandria text-[12px] text-ink-secondary">{formatDate(visit.visitDate)}</Text>
                    </View>
                    <View className="flex-1 flex-row items-center gap-1.5">
                      <Ionicons name="location-outline" size={14} color="#71889D" />
                      <Text className="flex-1 font-alexandria text-[12px] text-ink-secondary" numberOfLines={1}>{visit.branchName}</Text>
                    </View>
                  </View>
                </Surface>
              </View>
            </View>
        )}
      />
    </Screen>
  );
}
