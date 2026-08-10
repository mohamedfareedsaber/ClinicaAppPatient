import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, Screen, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function InstructionsScreen() {
  const { t, rtl } = useI18n();
  const query = usePagedQuery(['instructions'], (page) => emrService.instructions(page));

  return (
    <Screen scroll={false}>
      <AppHeader title={t('instructions')} />
      <PagedFlatList
        query={query}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
            <Surface
              className="p-3"
              onPress={() => router.push(`/emr/request/${item.id}`)}>
              <View className="flex-row items-start gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-brand-50">
                  <Ionicons name="document-text-outline" size={22} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                    {item.itemNames.join('، ') || item.typeName}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                    {item.doctorName} · {formatDate(item.visitDate)}
                  </Text>
                  {item.notes ? (
                    <Text
                      className="mt-2 font-alexandria text-[12px] leading-5 text-ink-secondary"
                      numberOfLines={3}>
                      {item.notes}
                    </Text>
                  ) : null}
                </View>
                <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={18} color="#8096AA" />
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
