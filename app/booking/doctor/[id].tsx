import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { catalogService } from '@/api/services';
import { AppHeader, BookingStepper, InitialAvatar, PrimaryButton, Screen, StateView, Surface } from '@/components/ui';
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
          <Surface className="overflow-hidden border-brand-900 bg-brand-900 p-4">
            <View className="flex-row items-center gap-3">
              <InitialAvatar name={doctorName} size={48} />
              <View className="flex-1">
                <Text className="font-alexandria-bold text-[15px] text-white">{doctorName}</Text>
                <Text className="mt-1 font-alexandria text-[11px] text-white/65">{doctor?.specialtyName}</Text>
              </View>
              <View className="h-10 w-10 items-center justify-center rounded-[15px] bg-white/10">
                <Ionicons name="git-branch-outline" size={20} color="#FFFFFF" />
              </View>
            </View>
          </Surface>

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
                accessibilityState={{ checked: selected }}
                className={`relative min-h-[128px] overflow-hidden rounded-card border bg-surface p-4 ${selected ? 'border-2 border-brand-600' : 'border-line'}`}>
                <View className={`absolute bottom-0 top-0 w-1.5 ${selected ? 'bg-brand-600' : 'bg-transparent'}`} />
                <View className="flex-row items-start gap-3">
                  <View className={`h-12 w-12 items-center justify-center rounded-[18px] ${selected ? 'bg-brand-900' : 'bg-brand-50'}`}>
                    <Ionicons name="business-outline" size={23} color={selected ? '#FFFFFF' : '#2D7EC5'} />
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
                  <View className={`h-7 w-7 items-center justify-center rounded-[10px] border ${selected ? 'border-brand-600 bg-brand-600' : 'border-line bg-surface'}`}>
                    {selected ? <Ionicons name="checkmark" size={15} color="#FFFFFF" /> : null}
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
