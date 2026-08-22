import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import {
  AppHeader,
  InitialAvatar,
  PastelStat,
  PrimaryButton,
  Screen,
  SectionHeading,
  StateView,
  StatusBadge,
  Surface
} from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate, formatTime, localizedName } from '@/lib/format';
import { useDoctorSessionStore } from '@/store/doctor-session';

export default function DoctorHomeScreen() {
  const { t, language } = useI18n();
  const profile = useDoctorSessionStore((state) => state.profile);
  const query = useQuery({
    queryKey: ['doctor-dashboard'],
    queryFn: doctorDemoService.dashboard
  });

  const doctorName = localizedName(profile?.nameAr, profile?.nameEn, language);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('doctorHome')} subtitle={doctorName} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        <View className="gap-4">
          <Surface className="border-brand-100 bg-brand-50 p-4">
            <Text className="font-alexandria-bold text-[16px] text-ink-primary">{doctorName}</Text>
            <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
              {profile?.specialtyName} · {profile?.branchName}
            </Text>
          </Surface>

          <View className="flex-row flex-wrap gap-2.5">
            <PastelStat icon="users" label={t('doctorPatients')} value={String(query.data?.patientsCount ?? 0)} tone="sky" />
            <PastelStat icon="pill" label={t('prescriptions')} value={String(query.data?.prescriptionsCount ?? 0)} tone="mint" />
            <PastelStat icon="flask" label={t('resultsRequired')} value={String(query.data?.pendingResultsCount ?? 0)} tone="peach" />
          </View>

          <PrimaryButton
            title={t('doctorAddPrescription')}
            onPress={() => router.push('/doctor/prescription/new' as never)}
          />

          <SectionHeading title={t('doctorTodayAppointments')} />
          {(query.data?.todayAppointments.length ?? 0) === 0 ? (
            <Surface className="p-4">
              <Text className="font-alexandria text-[13px] text-ink-secondary">{t('doctorNoAppointmentsToday')}</Text>
            </Surface>
          ) : (
            query.data?.todayAppointments.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => router.push(`/doctor/appointment/${item.id}` as never)}>
                <Surface className="mb-2 p-4">
                  <View className="flex-row items-center gap-3">
                    <InitialAvatar name={item.patientNameAr} size={44} />
                    <View className="flex-1">
                      <Text className="font-alexandria-semibold text-[14px] text-ink-primary">
                        {localizedName(item.patientNameAr, item.patientNameEn, language)}
                      </Text>
                      <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                        {formatDate(item.visitDate)} · {formatTime(item.fromTime)}
                      </Text>
                    </View>
                    <StatusBadge text={item.statusName} tone="success" />
                  </View>
                </Surface>
              </Pressable>
            ))
          )}

          <SectionHeading title={t('doctorRecentPrescriptions')} />
          <Pressable onPress={() => router.push('/doctor/prescriptions' as never)}>
            <Surface className="flex-row items-center justify-between p-4">
              <View className="flex-row items-center gap-3">
                <View className="h-11 w-11 items-center justify-center rounded-full bg-clinical-50">
                  <AppIcon name="pill" size={22} tone="success" />
                </View>
                <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                  {t('doctorViewAllPrescriptions')}
                </Text>
              </View>
              <AppIcon name="chevronLeft" size={18} muted />
            </Surface>
          </Pressable>
        </View>
      </StateView>
    </Screen>
  );
}
