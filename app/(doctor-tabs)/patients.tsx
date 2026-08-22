import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { AppHeader, InitialAvatar, Screen, StateView, Surface } from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate, localizedName } from '@/lib/format';

export default function DoctorPatientsScreen() {
  const { t, language, rtl } = useI18n();
  const query = useQuery({
    queryKey: ['doctor-patients'],
    queryFn: doctorDemoService.patients
  });

  return (
    <Screen refreshing={query.isRefetching} onRefresh={() => void query.refetch()}>
      <AppHeader title={t('doctorPatients')} subtitle={t('doctorPatientsSubtitle')} />
      <StateView loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        <View className="gap-2">
          {query.data?.map((patient) => (
            <Pressable key={patient.id} onPress={() => router.push(`/doctor/patient/${patient.id}` as never)}>
              <Surface className="p-4">
                <View className="flex-row items-center gap-3">
                  <InitialAvatar name={patient.nameAr} size={48} />
                  <View className="flex-1">
                    <Text className="font-alexandria-semibold text-[14px] text-ink-primary">
                      {localizedName(patient.nameAr, patient.nameEn, language)}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                      {patient.code} · {patient.age} {t('yearsOld')}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-muted">
                      {patient.mobileNumber}
                    </Text>
                  </View>
                  <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} muted />
                </View>
              </Surface>
            </Pressable>
          ))}
        </View>
      </StateView>
    </Screen>
  );
}
