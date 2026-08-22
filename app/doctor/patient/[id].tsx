import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import {
  AppHeader,
  InitialAvatar,
  PrimaryButton,
  Screen,
  SectionHeading,
  StateView,
  Surface
} from '@/components/ui';
import { doctorDemoService } from '@/doctor-demo/service';
import { useI18n } from '@/i18n';
import { formatDate, localizedName } from '@/lib/format';

export default function DoctorPatientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const patientId = Number(id);
  const { t, language, rtl } = useI18n();

  const patient = useQuery({
    queryKey: ['doctor-patient', patientId],
    queryFn: () => doctorDemoService.patient(patientId),
    enabled: Number.isFinite(patientId)
  });
  const summary = useQuery({
    queryKey: ['doctor-patient-summary', patientId],
    queryFn: () => doctorDemoService.patientSummary(patientId),
    enabled: Number.isFinite(patientId)
  });
  const visits = useQuery({
    queryKey: ['doctor-patient-visits', patientId],
    queryFn: () => doctorDemoService.patientVisits(patientId),
    enabled: Number.isFinite(patientId)
  });
  const prescriptions = useQuery({
    queryKey: ['doctor-patient-prescriptions', patientId],
    queryFn: () => doctorDemoService.patientPrescriptions(patientId),
    enabled: Number.isFinite(patientId)
  });
  const diagnoses = useQuery({
    queryKey: ['doctor-patient-diagnoses', patientId],
    queryFn: () => doctorDemoService.patientDiagnoses(patientId),
    enabled: Number.isFinite(patientId)
  });

  const data = patient.data;

  return (
    <Screen>
      <AppHeader
        title={data ? localizedName(data.nameAr, data.nameEn, language) : t('doctorPatients')}
        subtitle={data?.code}
      />
      <StateView loading={patient.isLoading} error={patient.error} onRetry={() => void patient.refetch()}>
        {data ? (
          <View className="gap-4">
            <Surface className="p-4">
              <View className="flex-row items-center gap-3">
                <InitialAvatar name={data.nameAr} size={54} />
                <View className="flex-1">
                  <Text className="font-alexandria-bold text-[16px] text-ink-primary">
                    {localizedName(data.nameAr, data.nameEn, language)}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                    {data.genderName} · {data.age} {t('yearsOld')}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{data.mobileNumber}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-muted">
                    {t('birthDate')}: {formatDate(data.birthDate)}
                  </Text>
                </View>
              </View>
            </Surface>

            <View className="flex-row flex-wrap gap-2">
              <StatChip label={t('visits')} value={summary.data?.visitsCount ?? 0} />
              <StatChip label={t('prescriptions')} value={summary.data?.prescriptionsCount ?? 0} />
              <StatChip label={t('labRequests')} value={summary.data?.labRequestsCount ?? 0} />
            </View>

            <PrimaryButton
              title={t('doctorAddPrescriptionForPatient')}
              onPress={() =>
                router.push({
                  pathname: '/doctor/prescription/new' as never,
                  params: { patientId: String(patientId) }
                })
              }
            />

            <SectionHeading title={t('visits')} />
            {(visits.data?.length ?? 0) === 0 ? (
              <EmptyNote text={t('empty')} />
            ) : (
              visits.data?.map((visit) => (
                <Pressable key={visit.id} onPress={() => router.push(`/doctor/visit/${visit.id}` as never)}>
                  <Surface className="mb-2 p-4">
                    <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                      {formatDate(visit.visitDate)}
                    </Text>
                    <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">{visit.statusName}</Text>
                  </Surface>
                </Pressable>
              ))
            )}

            <SectionHeading title={t('prescriptions')} />
            {(prescriptions.data?.length ?? 0) === 0 ? (
              <EmptyNote text={t('empty')} />
            ) : (
              prescriptions.data?.map((item) => (
                <Pressable key={item.id} onPress={() => router.push(`/doctor/prescription/${item.id}` as never)}>
                  <Surface className="mb-2 p-4">
                    <View className="flex-row items-center justify-between">
                      <View>
                        <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                          {formatDate(item.visitDate)}
                        </Text>
                        <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                          {t('medicineCount', { count: item.medicinesCount })}
                        </Text>
                      </View>
                      <AppIcon name={rtl ? 'chevronLeft' : 'chevronRight'} size={18} muted />
                    </View>
                  </Surface>
                </Pressable>
              ))
            )}

            <SectionHeading title={t('diagnoses')} />
            {(diagnoses.data?.length ?? 0) === 0 ? (
              <EmptyNote text={t('empty')} />
            ) : (
              diagnoses.data?.map((item) => (
                <Surface key={item.id} className="mb-2 p-4">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{item.name}</Text>
                  <Text className="mt-1 font-alexandria text-[12px] text-ink-secondary">
                    {item.icdCode ?? '—'} · {formatDate(item.visitDate)}
                  </Text>
                </Surface>
              ))
            )}
          </View>
        ) : null}
      </StateView>
    </Screen>
  );
}

function StatChip({ label, value }: { label: string; value: number }) {
  return (
    <View className="rounded-full bg-brand-50 px-3 py-2">
      <Text className="font-alexandria-semibold text-[11px] text-brand">
        {label}: {value}
      </Text>
    </View>
  );
}

function EmptyNote({ text }: { text: string }) {
  return (
    <Surface className="p-4">
      <Text className="font-alexandria text-[12px] text-ink-secondary">{text}</Text>
    </Surface>
  );
}
