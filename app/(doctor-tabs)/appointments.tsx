import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppHeader,
  InitialAvatar,
  Screen,
  SegmentedControl,
  StateView,
  StatusBadge,
  Surface
} from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate, formatTime, localizedName } from '@/lib/format';

export default function DoctorAppointmentsScreen() {
  const { t, language } = useI18n();
  const [scope, setScope] = useState<'today' | 'upcoming' | 'past'>('today');
  const query = useQuery({
    queryKey: ['doctor-appointments', scope],
    queryFn: () => doctorDemoService.appointments(scope)
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('doctorAppointments')} />
      <SegmentedControl
        value={scope}
        onChange={setScope}
        options={[
          { value: 'today', label: t('doctorToday') },
          { value: 'upcoming', label: t('upcoming') },
          { value: 'past', label: t('past') }
        ]}
      />
      <StateView
        loading={query.isLoading}
        error={query.error}
        empty={!query.data?.length}
        emptyText={t('doctorNoAppointments')}
        onRetry={() => void query.refetch()}>
        <View className="mt-4 gap-2">
          {query.data?.map((item) => (
            <Pressable key={item.id} onPress={() => router.push(`/doctor/appointment/${item.id}` as never)}>
              <Surface className="p-4">
                <View className="flex-row items-center gap-3">
                  <InitialAvatar name={item.patientNameAr} size={46} />
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[14px] text-ink-primary">
                      {localizedName(item.patientNameAr, item.patientNameEn, language)}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                      {item.patientCode}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                      {formatDate(item.visitDate)} · {formatTime(item.fromTime)} — {formatTime(item.toTime)}
                    </Text>
                  </View>
                  <StatusBadge text={item.statusName} tone={item.status === 3 ? 'neutral' : 'success'} />
                </View>
              </Surface>
            </Pressable>
          ))}
        </View>
      </StateView>
    </Screen>
  );
}
