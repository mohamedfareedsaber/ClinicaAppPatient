import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  bookingService,
  emrService,
  notificationService,
  profileService,
  resultsService
} from '@/api/services';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { BrandMark } from '@/components/BrandLoader';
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
import { useAppTheme } from '@/theme';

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
      {/* Top Profile & Today Date Header */}
      <View className="z-10 flex-row items-center justify-between pb-4 pt-1">
        <View className="flex-1 flex-row items-center gap-3">
          <InitialAvatar name={patientName} size={48} />
          <View className="flex-1">
            <Text className="font-alexandria-bold text-[11px] uppercase tracking-wider text-brand">
              {dateString}
            </Text>
            <Text
              className="mt-0.5 font-alexandria-bold text-[22px] leading-7 text-ink-primary"
              numberOfLines={1}>
              {t('welcome')}, {patientName?.split(' ')[0] || '—'}
            </Text>
          </View>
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
          {/* Quick Service Action Grid (4 Key Actions) */}
          <View className="flex-row flex-wrap gap-2.5">
            <QuickActionButton
              icon="calendar"
              label={t('newBooking')}
              color="bg-brand-600"
              onPress={() => router.push('/booking/doctors')}
            />
            <QuickActionButton
              icon="folder"
              label={t('medicalRecord')}
              color="bg-clinical-500"
              onPress={() => router.push('/(tabs)/emr')}
            />
            <QuickActionButton
              icon="flask"
              label={t('labs')}
              color="bg-warning"
              onPress={() => router.push('/emr/requests?type=1')}
            />
            <QuickActionButton
              icon="pill"
              label={t('prescriptions')}
              color="bg-danger"
              onPress={() => router.push('/emr/prescriptions')}
            />
          </View>

          {/* Spotlight Upcoming Appointment */}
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
                    <View className="flex-row items-center gap-2">
                      <View className="h-2.5 w-2.5 rounded-full bg-white" />
                      <Text className="font-alexandria-bold text-[12px] uppercase tracking-wide text-white/90">
                        {t('nextAppointment')}
                      </Text>
                    </View>
                    <StatusBadge text={nextAppointment.statusName} tone="success" />
                  </View>

                  <View className="mt-5 flex-row items-center gap-3.5">
                    <View className="h-13 w-13 items-center justify-center rounded-[16px] bg-white/15 border border-white/20">
                      <Text className="font-alexandria-bold text-[20px] text-white">
                        {nextAppointment.doctorName.trim().slice(0, 1)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="font-alexandria-bold text-[17px] text-white" numberOfLines={1}>
                        {nextAppointment.doctorName}
                      </Text>
                      <Text className="mt-0.5 font-alexandria-medium text-[12px] text-white/80">
                        {nextAppointment.specialtyName}
                      </Text>
                      <View className="mt-1.5 flex-row items-center gap-1.5">
                        <AppIcon name="mapPin" size={13} color="#FFFFFF" />
                        <Text className="flex-1 font-alexandria text-[11px] text-white/75" numberOfLines={1}>
                          {nextAppointment.branchName}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <View className="mt-5 flex-row items-center justify-between rounded-[16px] border border-white/15 bg-white/10 px-4 py-3">
                    <View className="flex-row items-center gap-2">
                      <AppIcon name="calendar" size={16} color="#FFFFFF" />
                      <Text className="font-alexandria-bold text-[12px] text-white">
                        {formatDate(nextAppointment.visitDate)}
                      </Text>
                    </View>
                    <View className="h-4 w-px bg-white/20" />
                    <View className="flex-row items-center gap-2">
                      <AppIcon name="clock" size={16} color="#FFFFFF" />
                      <Text className="font-alexandria-bold text-[12px] text-white">
                        {formatTime(nextAppointment.fromTime)}
                      </Text>
                    </View>
                    <AppIcon name={rtl ? 'arrowLeft' : 'arrowRight'} size={16} color="#FFFFFF" />
                  </View>
                </ClinicHero>
              )}
            </Pressable>
          ) : (
            <Surface className="p-5 border-line/60 bg-surface">
              <View className="flex-row items-center gap-3.5">
                <View className="h-12 w-12 items-center justify-center rounded-[16px] bg-brand-50">
                  <AppIcon name="calendar" size={24} color={theme.colors.brand} />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[15px] text-ink-primary">
                    {t('noAppointment')}
                  </Text>
                  <Text className="mt-0.5 font-alexandria text-[12px] text-ink-secondary">
                    {t('noAppointmentBody')}
                  </Text>
                </View>
              </View>
              <PrimaryButton
                title={t('newBooking')}
                icon="plus"
                onPress={() => router.push('/booking/doctors')}
                containerStyle={{ marginTop: 16 }}
              />
            </Surface>
          )}

          {/* Pending Upload Results Alert */}
          {(pending.data?.length ?? 0) > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('uploadResult')}
              onPress={() => router.push('/pending-results')}>
              <View className="flex-row items-center gap-3.5 rounded-[22px] border border-warning-100 bg-warning-50 px-4 py-3.5">
              <View className="h-11 w-11 items-center justify-center rounded-[14px] bg-warning">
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
              <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} color={theme.colors.warning} />
              </View>
            </Pressable>
          ) : null}

          {/* Medical Summary Tiles */}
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

function QuickActionButton({
  icon,
  label,
  color,
  onPress
}: {
  icon: AppIconName;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={{ width: '48%', flexGrow: 1 }}>
      <View className="flex-row items-center gap-3 rounded-[18px] border border-line/60 bg-surface p-3.5">
        <View className={`h-10 w-10 items-center justify-center rounded-[12px] ${color}`}>
          <AppIcon name={icon} size={19} color="#FFFFFF" />
        </View>
        <Text className="flex-1 font-alexandria-bold text-[12px] text-ink-primary" numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
