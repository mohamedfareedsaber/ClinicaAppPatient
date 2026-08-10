import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  bookingService,
  emrService,
  notificationService,
  profileService,
  resultsService
} from '@/api/services';
import {
  IconButton,
  InitialAvatar,
  PrimaryButton,
  Screen,
  SectionHeading,
  StateView,
  StatusBadge,
  Surface
} from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate, formatTime, localizedName } from '@/lib/format';
import { useSessionStore } from '@/store/session';

export default function HomeScreen() {
  const { t, rtl, language } = useI18n();
  const storedPatient = useSessionStore((state) => state.patient);
  const profile = useQuery({ queryKey: ['profile'], queryFn: profileService.me });
  const appointment = useQuery({
    queryKey: ['reservations', 'upcoming', 1],
    queryFn: () => bookingService.list('upcoming', 1)
  });
  const emr = useQuery({ queryKey: ['emr-summary'], queryFn: emrService.summary });
  const pending = useQuery({ queryKey: ['pending-results'], queryFn: resultsService.pending });
  const unread = useQuery({
    queryKey: ['notification-count'],
    queryFn: notificationService.unreadCount
  });

  const patient = profile.data ?? storedPatient;
  const patientName = localizedName(patient?.nameAr, patient?.nameEn, language);
  const nextAppointment = appointment.data?.data[0];
  const isInitialLoading =
    !patient && (profile.isLoading || appointment.isLoading || emr.isLoading);

  const refresh = async () => {
    await Promise.all([
      profile.refetch(),
      appointment.refetch(),
      emr.refetch(),
      pending.refetch(),
      unread.refetch()
    ]);
  };

  return (
    <Screen refreshing={profile.isRefetching} onRefresh={() => void refresh()}>
      <View className="z-10 flex-row items-center justify-between pb-5 pt-3">
        <View className="flex-1 flex-row items-center gap-3">
          <InitialAvatar name={patientName} size={52} />
          <View className="flex-1">
            <Text className="font-alexandria text-[11px] text-ink-secondary">
              {t('welcome')}
            </Text>
            <Text
              className="mt-0.5 font-alexandria-bold text-[21px] leading-7 text-ink-primary"
              numberOfLines={1}>
              {patientName}
            </Text>
          </View>
        </View>
        <IconButton
          icon="notifications-outline"
          label={t('notifications')}
          badge={unread.data?.count}
          onPress={() => router.push('/notifications')}
        />
      </View>

      <StateView loading={isInitialLoading} error={profile.error} onRetry={() => void refresh()}>
        <View className="gap-4">
          {nextAppointment ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('nextAppointment')}
              onPress={() => router.push(`/reservation/${nextAppointment.id}`)}>
              {({ pressed }) => (
                <LinearGradient
                  colors={['#0D2A45', '#07526B', '#2D7EC5']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  className="relative min-h-[244px] overflow-hidden rounded-bubble p-5"
                  style={{ transform: [{ scale: pressed ? 0.99 : 1 }] }}>
                  <View className="absolute -right-14 -top-20 h-52 w-52 rounded-full border-[28px] border-white/5" />
                  <View className="absolute -bottom-20 -left-14 h-48 w-48 rounded-full bg-clinical-500/15" />

                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="font-alexandria text-[11px] text-white/60">
                        {t('upcomingJourney')}
                      </Text>
                      <Text className="mt-1 font-alexandria-bold text-[19px] text-white">
                        {t('nextAppointment')}
                      </Text>
                    </View>
                    <View className="h-11 w-11 items-center justify-center rounded-[16px] border border-white/15 bg-white/10">
                      <Ionicons
                        name={rtl ? 'arrow-back' : 'arrow-forward'}
                        size={19}
                        color="#FFFFFF"
                      />
                    </View>
                  </View>

                  <View className="mt-7 flex-row items-center gap-3">
                    <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-white/12">
                      <Text className="font-alexandria-bold text-[19px] text-white">
                        {nextAppointment.doctorName.trim().slice(0, 1)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="font-alexandria-bold text-[16px] text-white" numberOfLines={1}>
                        {nextAppointment.doctorName}
                      </Text>
                      <Text className="mt-1 font-alexandria text-[11px] text-white/65">
                        {nextAppointment.specialtyName}
                      </Text>
                      <View className="mt-2 flex-row items-center gap-1.5">
                        <Ionicons name="location-outline" size={14} color="#BDE8F3" />
                        <Text className="flex-1 font-alexandria text-[11px] text-white/70" numberOfLines={1}>
                          {nextAppointment.branchName}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="mt-6 flex-row items-center rounded-[20px] border border-white/10 bg-white/10 p-3.5">
                    <View className="flex-1">
                      <Text className="font-alexandria text-[10px] text-white/55">{t('date')}</Text>
                      <Text className="mt-1 font-alexandria-semibold text-[12px] text-white">
                        {formatDate(nextAppointment.visitDate)}
                      </Text>
                    </View>
                    <View className="mx-3 h-8 w-px bg-white/15" />
                    <View className="flex-1">
                      <Text className="font-alexandria text-[10px] text-white/55">{t('time')}</Text>
                      <Text className="mt-1 font-alexandria-semibold text-[12px] text-white">
                        {formatTime(nextAppointment.fromTime)}
                      </Text>
                    </View>
                    <StatusBadge text={nextAppointment.statusName} tone="success" />
                  </View>
                </LinearGradient>
              )}
            </Pressable>
          ) : (
            <Surface className="overflow-hidden border-brand-100 bg-brand-50">
              <View className="flex-row items-center gap-3">
                <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-surface">
                  <Ionicons name="calendar-clear-outline" size={26} color="#2D7EC5" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[14px] text-ink-primary">
                    {t('noAppointment')}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[11px] leading-5 text-ink-secondary">
                    {t('noAppointmentBody')}
                  </Text>
                </View>
              </View>
              <PrimaryButton
                title={t('newBooking')}
                onPress={() => router.push('/booking/doctors')}
                className="mt-4"
              />
            </Surface>
          )}

          {(pending.data?.length ?? 0) > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('uploadResult')}
              onPress={() => router.push('/pending-results')}
              className="flex-row items-center gap-3 rounded-[22px] border border-amber-200 bg-amber-50 px-4 py-3.5">
              <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-surface">
                <Ionicons name="flask-outline" size={23} color="#F29A38" />
              </View>
              <View className="flex-1">
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                  {t('resultsRequired')}
                </Text>
                <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                  {t('pendingUploadCount', { count: pending.data?.length ?? 0 })}
                </Text>
              </View>
              <View className="h-9 w-9 items-center justify-center rounded-[14px] bg-brand-900">
                <Ionicons name={rtl ? 'arrow-back' : 'arrow-forward'} size={17} color="#FFFFFF" />
              </View>
            </Pressable>
          ) : null}

          <SectionHeading title={t('quickActions')} />
          <Surface className="p-2">
            <View className="flex-row">
              <HomeAction
                icon="calendar-clear-outline"
                title={t('newBooking')}
                body={t('bookingHelper')}
                onPress={() => router.push('/booking/doctors')}
              />
              <View className="my-3 w-px bg-line" />
              <HomeAction
                icon="folder-open-outline"
                title={t('medicalRecord')}
                body={t('careJourney')}
                onPress={() => router.push('/(tabs)/emr')}
              />
            </View>
          </Surface>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('medicalRecord')}
            onPress={() => router.push('/(tabs)/emr')}>
            <Surface className="overflow-hidden p-0">
              <View className="flex-row items-center justify-between px-4.5 pb-3 pt-4.5">
                <View>
                  <Text className="font-alexandria text-[10px] text-ink-muted">
                    {t('medicalSummary')}
                  </Text>
                  <Text className="mt-1 font-alexandria-bold text-[17px] text-ink-primary">
                    {t('careJourney')}
                  </Text>
                </View>
                <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-clinical-50">
                  <Ionicons name="pulse-outline" size={23} color="#20BFA3" />
                </View>
              </View>
              <View className="flex-row bg-brand-50 px-2 py-4">
                <Metric value={emr.data?.visitsCount ?? 0} label={t('visits')} />
                <Metric value={emr.data?.labRequestsCount ?? 0} label={t('labs')} />
                <Metric value={emr.data?.prescriptionsCount ?? 0} label={t('prescriptions')} />
              </View>
            </Surface>
          </Pressable>
        </View>
      </StateView>
    </Screen>
  );
}

function HomeAction({
  icon,
  title,
  body,
  onPress
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      className="min-h-[136px] flex-1 justify-between rounded-[20px] p-3">
      <View className="h-11 w-11 items-center justify-center rounded-[16px] bg-brand-50">
        <Ionicons name={icon} size={23} color="#2D7EC5" />
      </View>
      <View>
        <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{title}</Text>
        <Text className="mt-1 font-alexandria text-[10px] leading-4 text-ink-secondary" numberOfLines={2}>
          {body}
        </Text>
      </View>
    </Pressable>
  );
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 items-center gap-1">
      <Text className="font-alexandria-bold text-[20px] text-accent">{value}</Text>
      <Text className="font-alexandria text-[10px] text-ink-secondary">{label}</Text>
    </View>
  );
}
