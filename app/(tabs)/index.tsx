import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import {
  bookingService,
  emrService,
  notificationService,
  profileService,
  resultsService
} from '@/api/services';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import {
  ClinicHero,
  IconButton,
  InitialAvatar,
  PastelStat,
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
import { MA3N, useAppTheme } from '@/theme';

export default function HomeScreen() {
  const { t, rtl, language } = useI18n();
  const theme = useAppTheme();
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

  const dateString = new Date().toLocaleDateString(
    language === 'ar' ? 'ar-EG' : 'en-US',
    { weekday: 'long', day: 'numeric', month: 'long' }
  );

  return (
    <Screen refreshing={profile.isRefetching} onRefresh={() => void refresh()}>
      {/* Airy symmetric header: avatar left, bell right */}
      <View className="z-10 flex-row items-center justify-between pb-6 pt-1">
        <InitialAvatar name={patientName} size={52} />
        <View className="mx-3 flex-1 items-center">
          <Text className="text-center font-alexandria-semibold text-micro uppercase tracking-wide text-brand">
            {dateString}
          </Text>
          <Text
            className="mt-1 text-center font-alexandria-bold text-title text-ink-primary"
            numberOfLines={1}>
            {t('welcome')}, {patientName?.split(' ')[0] || '—'}
          </Text>
        </View>
        <IconButton
          icon="bell"
          label={t('notifications')}
          badge={unread.data?.count}
          onPress={() => router.push('/notifications')}
        />
      </View>

      <StateView
        loading={isInitialLoading}
        error={profile.error && !patient ? profile.error : undefined}
        onRetry={() => void refresh()}>
        <View className="gap-5">
          {nextAppointment ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('nextAppointment')}
              onPress={() => router.push(`/reservation/${nextAppointment.id}`)}>
              {({ pressed }) => (
                <ClinicHero
                  className="min-h-[210px]"
                  style={{ transform: [{ scale: pressed ? 0.985 : 1 }] }}>
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2 rounded-full border border-white/20 bg-white/14 px-3.5 py-1.5">
                      <View className="h-2 w-2 rounded-full bg-brand-300" />
                      <Text className="font-alexandria-bold text-micro uppercase tracking-wide text-white/95">
                        {t('nextAppointment')}
                      </Text>
                    </View>
                    <StatusBadge text={nextAppointment.statusName} tone="info" />
                  </View>

                  <View className="mt-5 flex-row items-center gap-4">
                    <View className="h-14 w-14 items-center justify-center rounded-full border border-white/25 bg-white/15">
                      <Text className="font-alexandria-bold text-[22px] text-white">
                        {nextAppointment.doctorName.trim().slice(0, 1)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="font-alexandria-bold text-headline text-white" numberOfLines={1}>
                        {nextAppointment.doctorName}
                      </Text>
                      <Text className="mt-0.5 font-alexandria-medium text-caption text-white/80">
                        {nextAppointment.specialtyName}
                      </Text>
                      <View className="mt-1.5 flex-row items-center gap-1.5">
                        <AppIcon name="mapPin" size={13} color="rgba(255,255,255,0.8)" />
                        <Text className="flex-1 font-alexandria text-[11px] text-white/75" numberOfLines={1}>
                          {nextAppointment.branchName}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="mt-5 flex-row items-center justify-between rounded-[20px] border border-white/20 bg-white/12 px-4 py-3.5">
                    <View className="flex-row items-center gap-2">
                      <AppIcon name="calendar" size={16} color="#FFFFFF" />
                      <Text className="font-alexandria-bold text-caption text-white">
                        {formatDate(nextAppointment.visitDate)}
                      </Text>
                    </View>
                    <View className="h-4 w-px bg-white/25" />
                    <View className="flex-row items-center gap-2">
                      <AppIcon name="clock" size={16} color="#FFFFFF" />
                      <Text className="font-alexandria-bold text-caption text-white">
                        {formatTime(nextAppointment.fromTime)}
                      </Text>
                    </View>
                    <AppIcon name={rtl ? 'arrowLeft' : 'arrowRight'} size={16} color="#FFFFFF" />
                  </View>
                </ClinicHero>
              )}
            </Pressable>
          ) : (
            <Surface className="p-5">
              <View className="flex-row items-center gap-4">
                <View
                  className="h-14 w-14 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: theme.dark ? 'rgba(23,128,176,0.22)' : MA3N.soft,
                    borderWidth: 1,
                    borderColor: theme.dark ? 'rgba(75,175,212,0.25)' : 'rgba(23,128,176,0.15)'
                  }}>
                  <AppIcon name="calendar" size={26} color={theme.colors.brand} />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-headline text-ink-primary">
                    {t('noAppointment')}
                  </Text>
                  <Text className="mt-1 font-alexandria text-caption text-ink-secondary">
                    {t('noAppointmentBody')}
                  </Text>
                </View>
              </View>
              <PrimaryButton
                title={t('newBooking')}
                icon="plus"
                onPress={() => router.push('/booking/doctors')}
                containerStyle={{ marginTop: 18 }}
              />
            </Surface>
          )}

          <View>
            <SectionHeading title={t('quickActions')} />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingVertical: 6 }}>
              <QuickChip
                icon="calendar"
                label={t('newBooking')}
                tone="brand"
                onPress={() => router.push('/booking/doctors')}
              />
              <QuickChip
                icon="folder"
                label={t('medicalRecord')}
                tone="sky"
                onPress={() => router.push('/(tabs)/emr')}
              />
              <QuickChip
                icon="flask"
                label={t('labs')}
                tone="peach"
                onPress={() => router.push('/emr/requests?type=1')}
              />
              <QuickChip
                icon="pill"
                label={t('prescriptions')}
                tone="mist"
                onPress={() => router.push('/emr/prescriptions')}
              />
            </ScrollView>
          </View>

          {(pending.data?.length ?? 0) > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('uploadResult')}
              onPress={() => router.push('/pending-results')}>
              <View
                className="flex-row items-center gap-3.5 overflow-hidden rounded-card border border-warning-100 px-4 py-4"
                style={{
                  backgroundColor: theme.dark ? 'rgba(72,48,12,0.55)' : 'rgba(255,247,235,0.9)',
                  shadowColor: theme.colors.warning,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: 0.1,
                  shadowRadius: 14
                }}>
                <View className="h-12 w-12 items-center justify-center rounded-full bg-warning">
                  <AppIcon name="flask" size={20} color="#FFFFFF" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[14px] text-ink-primary">
                    {t('resultsRequired')}
                  </Text>
                  <Text className="mt-0.5 font-alexandria text-[11px] text-ink-secondary">
                    {t('pendingUploadCount', { count: pending.data?.length ?? 0 })}
                  </Text>
                </View>
                <AppIcon
                  name={rtl ? 'chevronLeft' : 'chevronRight'}
                  size={18}
                  color={theme.colors.warning}
                />
              </View>
            </Pressable>
          ) : null}

          <SectionHeading title={t('careJourney')} />
          <View className="flex-row gap-3">
            <PastelStat
              icon="stethoscope"
              label={t('visits')}
              value={emr.data?.visitsCount ?? 0}
              tone="mint"
              onPress={() => router.push('/emr/visits')}
            />
            <PastelStat
              icon="flask"
              label={t('labs')}
              value={emr.data?.labRequestsCount ?? 0}
              tone="sky"
              onPress={() => router.push('/emr/requests?type=1')}
            />
            <PastelStat
              icon="pill"
              label={t('prescriptions')}
              value={emr.data?.prescriptionsCount ?? 0}
              tone="peach"
              onPress={() => router.push('/emr/prescriptions')}
            />
          </View>
        </View>
      </StateView>
    </Screen>
  );
}

function QuickChip({
  icon,
  label,
  tone,
  onPress
}: {
  icon: AppIconName;
  label: string;
  tone: 'brand' | 'sky' | 'peach' | 'mist';
  onPress: () => void;
}) {
  const theme = useAppTheme();
  const colors = {
    brand: {
      bg: theme.dark ? 'rgba(23,128,176,0.22)' : '#E8F4FA',
      icon: theme.colors.brand
    },
    sky: {
      bg: theme.dark ? 'rgba(43,150,196,0.2)' : '#EAF6FB',
      icon: theme.dark ? '#4BAFD4' : MA3N.teal
    },
    peach: {
      bg: theme.dark ? '#4A3010' : '#FFF7EB',
      icon: theme.colors.warning
    },
    mist: {
      bg: theme.dark ? '#1A3050' : '#EEF2F8',
      icon: theme.dark ? '#8EB4D4' : '#4A6378'
    }
  }[tone];

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View
          className="min-w-[124px] flex-row items-center gap-2.5 rounded-full border px-3.5 py-3"
          style={{
            opacity: pressed ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
            backgroundColor: theme.colors.glass,
            borderColor: theme.dark ? 'rgba(75,175,212,0.16)' : 'rgba(255,255,255,0.85)',
            shadowColor: MA3N.navy,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: theme.dark ? 0.25 : 0.06,
            shadowRadius: 14,
            elevation: 2
          }}>
          <View
            className="h-9 w-9 items-center justify-center rounded-full"
            style={{ backgroundColor: colors.bg }}>
            <AppIcon name={icon} size={17} color={colors.icon} />
          </View>
          <Text className="font-alexandria-bold text-[12px] text-ink-primary" numberOfLines={1}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
