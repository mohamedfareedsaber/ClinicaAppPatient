import { Ionicons } from '@expo/vector-icons';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { notificationService } from '@/api/services';
import type { PatientNotification } from '@/api/types';
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, IconButton, Screen, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatRelativeTime } from '@/lib/format';
import { openNotificationDestination } from '@/lib/notificationNavigation';
import { queryClient } from '@/lib/query';

export default function NotificationsScreen() {
  const { t, language, rtl } = useI18n();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [openedAt] = useState(Date.now);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = usePagedQuery(['notifications', unreadOnly], (page) => notificationService.list(page, unreadOnly));
  const readAll = useMutation({
    mutationFn: notificationService.readAll,
    onSuccess: async () => {
      setActionError(null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
        queryClient.invalidateQueries({ queryKey: ['notification-count'] })
      ]);
    },
    onError: (error) => setActionError(error instanceof Error ? error.message : t('notificationActionFailed'))
  });

  const openNotification = async (item: PatientNotification) => {
    if (openingId !== null) return;
    setOpeningId(item.id);
    setActionError(null);
    try {
      if (!item.isRead) {
        await notificationService.read(item.id);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['notifications'] }),
          queryClient.invalidateQueries({ queryKey: ['notification-count'] })
        ]);
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t('notificationActionFailed'));
    } finally {
      setOpeningId(null);
      openNotificationDestination(item);
    }
  };

  return (
    <Screen scroll={false}>
      <AppHeader
        title={t('notifications')}
        subtitle={t('careJourney')}
        right={
          <IconButton
            icon={readAll.isPending ? 'sync-outline' : 'checkmark-done-outline'}
            label={t('markAllRead')}
            onPress={() => {
              if (!readAll.isPending) readAll.mutate();
            }}
          />
        }
      />
      {actionError ? (
        <View accessibilityRole="alert" className="mb-3 flex-row items-start gap-2 rounded-[16px] border border-red-100 bg-red-50 px-3.5 py-3">
          <Ionicons name="alert-circle-outline" size={19} color="#D6455D" />
          <Text className="flex-1 font-alexandria text-[11px] leading-5 text-danger">{actionError}</Text>
        </View>
      ) : null}
      <View className="mb-4 flex-row rounded-[20px] border border-line bg-surface p-1.5">
        {[{ label: t('all'), value: false }, { label: t('unread'), value: true }].map((item) => (
          <Pressable
            key={item.label}
            className={`min-h-11 flex-1 items-center justify-center rounded-[15px] ${unreadOnly === item.value ? 'bg-brand-900' : 'bg-transparent'}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: unreadOnly === item.value }}
            onPress={() => setUnreadOnly(item.value)}>
            <Text className={`font-alexandria-semibold text-[10px] ${unreadOnly === item.value ? 'text-white' : 'text-ink-muted'}`}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      <PagedFlatList
        query={query}
        keyExtractor={(item: PatientNotification) => String(item.id)}
        renderItem={({ item }: { item: PatientNotification }) => (
            <Surface
              className={`relative overflow-hidden p-4 ${item.isRead ? 'bg-surface' : 'border-brand-200 bg-brand-50'}`}
              onPress={() => void openNotification(item)}>
              {!item.isRead ? <View className="absolute bottom-0 top-0 w-1.5 bg-clinical-500" /> : null}
              <View className="flex-row items-start gap-3">
                <View className="relative h-12 w-12 items-center justify-center rounded-[18px] bg-surface">
                  <Ionicons name={openingId === item.id ? 'sync-outline' : 'notifications-outline'} size={22} color="#2D7EC5" />
                  {!item.isRead ? <View className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full bg-clinical-500" /> : null}
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.title}</Text>
                  <Text className="mt-1.5 font-alexandria text-[11px] leading-5 text-ink-secondary" numberOfLines={3}>{item.body}</Text>
                  <Text className="mt-2 font-alexandria text-[11px] text-ink-muted">
                    {formatRelativeTime(
                      item.createdAt,
                      openedAt,
                      language === 'ar' ? 'ar-EG' : 'en-US'
                    )}
                  </Text>
                </View>
                <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={17} color="#8096AA" />
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
