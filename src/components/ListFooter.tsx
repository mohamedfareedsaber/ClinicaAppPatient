import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { useI18n } from '@/i18n';

export function ListFooter({
  hasMore,
  loading,
  onPress
}: {
  hasMore?: boolean;
  loading?: boolean;
  onPress: () => void;
}) {
  const { t } = useI18n();
  if (!hasMore && !loading) return <View className="h-4" />;
  return (
    <Pressable
      style={{ flex: 1 }}
      disabled={loading}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={t('next')}
      accessibilityState={{ disabled: loading, busy: loading }}>
      <View className="my-3 min-h-12 items-center justify-center rounded-control border border-brand-200 bg-brand-50">
        {loading ? (
          <ActivityIndicator />
        ) : (
          <Text className="font-alexandria-semibold text-[12px] text-accent">{t('next')}</Text>
        )}
      </View>
    </Pressable>
  );
}
