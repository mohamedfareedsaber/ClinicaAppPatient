import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { notificationService } from '@/api/services';
import type { PatientNotification } from '@/api/types';
import { useAppFeedback } from '@/components/AppFeedback';
import { AppIcon } from "@/components/AppIcon";
import { PagedFlatList } from '@/components/PagedFlatList';
import { AppHeader, IconButton, Screen, SegmentedControl, Surface } from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { formatRelativeTime } from '@/lib/format';
import { apiMessage } from '@/lib/apiMessage';
import { openNotificationDestination } from '@/lib/notificationNavigation';
import { queryClient } from '@/lib/query';

export default function NotificationsScreen() {
  const { t, language, rtl } = useI18n();
  const feedback = useAppFeedback();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [openedAt] = useState(Date.now);
  const [openingId, setOpeningId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = usePagedQuery(['notifications', unreadOnly], (page) => notificationService.list(page, unreadOnly));
  const readAll = useMutation({
    mutationFn: notificationService.readAll,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
        queryClient.invalidateQueries({ queryKey: ['notification-count'] })
      ]);
      setActionError(null);
      feedback.success(t('markAllRead'));
    },
    onError: (error) => {
      const msg = apiMessage(error, t);
      setActionError(msg);
      feedback.error(t('error'), msg);
    }
  });

  const openNotification = async (item: PatientNotification) => {
    if (openingId !== null) return;
    setOpeningId(item.id);
    try {
      setActionError(null);
      if (!item.isRead) {
        await notificationService.read(item.id);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['notifications'] }),
          queryClient.invalidateQueries({ queryKey: ['notification-count'] })
        ]);
      }
    } catch (error) {
      const msg = apiMessage(error, t);
      setActionError(msg);
      feedback.error(t('error'), msg);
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
            icon={readAll.isPending ? 'refresh' : 'checkCheck'}
            label={t('markAllRead')}
            onPress={() => {
              if (!readAll.isPending) readAll.mutate();
            }}
          />
        }
      />
      <SegmentedControl
        value={unreadOnly ? 'unread' : 'all'}
        options={[
          { value: 'all', label: t('all') },
          { value: 'unread', label: t('unread') }
        ]}
        onChange={(next) => setUnreadOnly(next === 'unread')}
      />
      <PagedFlatList
        query={query}
        keyExtractor={(item: PatientNotification) => String(item.id)}
        renderItem={({ item }: { item: PatientNotification }) => (
            <Surface
              className={`relative overflow-hidden p-4 ${item.isRead ? 'bg-surface' : 'border-brand-200 bg-brand-50'}`}
              onPress={() => void openNotification(item)}>
              {!item.isRead ? <View className="absolute bottom-0 top-0 w-1.5 bg-clinical-500" /> : null}
              <View className="flex-row items-start gap-3">
                <View className="relative h-12 w-12 items-center justify-center rounded-full bg-surface">
                  <AppIcon name={openingId === item.id ? 'refresh' : 'bell'} size={22} />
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
                <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={17} muted />
              </View>
            </Surface>
        )}
      />
    </Screen>
  );
}
