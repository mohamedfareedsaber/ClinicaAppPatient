import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { catalogService } from '@/api/services';
import { AppIcon } from "@/components/AppIcon";
import { AppHeader, BookingStepper, ClinicHero, InitialAvatar, PrimaryButton, Screen, StateView } from '@/components/ui';
import { useI18n } from '@/i18n';
import { localizedName } from '@/lib/format';
import { useBookingStore } from '@/store/booking';

export default function DoctorBranchScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const doctorId = Number(id);
  const { t, language } = useI18n();
  const selectedDoctor = useBookingStore((state) => state.doctor);
  const branch = useBookingStore((state) => state.branch);
  const setBranch = useBookingStore((state) => state.setBranch);
  const query = useQuery({
    queryKey: ['doctor', doctorId],
    queryFn: () => catalogService.doctor(doctorId),
    enabled: Number.isFinite(doctorId)
  });
  const doctor = query.data ?? selectedDoctor;
  const doctorName = localizedName(doctor?.nameAr, doctor?.nameEn, language);

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('chooseBranch')} subtitle={t('chooseDoctor')} />
      <BookingStepper step={2} />
      <StateView loading={query.isLoading && !doctor} error={query.error} onRetry={() => void query.refetch()}>
        <View className="gap-3">
          <ClinicHero>
            <View className="flex-row items-center gap-3">
              <InitialAvatar name={doctorName} size={48} />
              <View className="flex-1">
                <Text className="font-alexandria-bold text-[15px] text-white">{doctorName}</Text>
                <Text className="mt-1 font-alexandria text-[11px] text-white/65">{doctor?.specialtyName}</Text>
              </View>
              <View className="h-10 w-10 items-center justify-center rounded-full bg-white/10">
                <AppIcon name="gitBranch" size={20} color="#FFFFFF" />
              </View>
            </View>
          </ClinicHero>

          {query.data?.about ? (
            <Text className="px-1 font-alexandria text-[11px] leading-6 text-ink-secondary">{query.data.about}</Text>
          ) : null}

          <Text className="mt-1 font-alexandria-semibold text-[17px] text-ink-primary">{t('chooseBranch')}</Text>
          {query.data?.branches.map((item) => {
            const selected = branch?.branchId === item.branchId;
            const firstDay = item.workingDays[0];
            return (
              <Pressable
                key={item.branchId}
                onPress={() => setBranch(item)}
                accessibilityRole="radio"
                accessibilityLabel={item.branchName}
                accessibilityState={{ checked: selected }}>
                <View
                  className={`relative min-h-[128px] overflow-hidden rounded-card border bg-surface p-4 ${selected ? 'border-2 border-brand-600' : 'border-line'}`}>
                <View className={`absolute bottom-0 top-0 w-1.5 ${selected ? 'bg-brand-600' : 'bg-transparent'}`} />
                <View className="flex-row items-start gap-3">
                  <View className={`h-12 w-12 items-center justify-center rounded-full ${selected ? 'bg-brand-50' : 'bg-muted'}`}>
                    <AppIcon name="building" size={23} />
                  </View>
                  <View className="flex-1 gap-1.5">
                    <Text className="font-alexandria-semibold text-[14px] text-ink-primary">{item.branchName}</Text>
                    {firstDay ? (
                      <View className="mt-2 self-start rounded-[12px] bg-brand-50 px-2.5 py-1.5">
                        <Text className="font-alexandria text-[11px] text-accent">
                          {firstDay.dayName} · {firstDay.fromTime} — {firstDay.toTime}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View className={`h-7 w-7 items-center justify-center rounded-full border ${selected ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface'}`}>
                    {selected ? <AppIcon name="check" size={15} color="#FFFFFF" /> : null}
                  </View>
                </View>
                </View>
              </Pressable>
            );
          })}
          <PrimaryButton
            title={t('showDays')}
            disabled={!branch}
            onPress={() => router.push('/booking/slot')}
          />
        </View>
      </StateView>
    </Screen>
  );
}
