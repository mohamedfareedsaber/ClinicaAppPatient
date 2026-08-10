import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { MedicalMenu } from '@/components/MedicalMenu';
import {
  AppHeader,
  PrimaryButton,
  Screen,
  SectionHeading,
  StateView,
  Surface
} from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';

export default function EmrHomeScreen() {
  const { t } = useI18n();
  const summary = useQuery({ queryKey: ['emr-summary'], queryFn: emrService.summary });

  return (
    <Screen refreshing={summary.isRefetching} onRefresh={() => void summary.refetch()}>
      <AppHeader title={t('medicalRecord')} subtitle={t('medicalTimeline')} back={false} />
      <StateView loading={summary.isLoading} error={summary.error} onRetry={() => void summary.refetch()}>
        <View className="gap-4">
          <Surface className="relative min-h-[210px] overflow-hidden border-brand-100 bg-surface p-0">
            <View className="absolute -right-20 -top-24 h-60 w-60 rounded-full bg-brand-50" />
            <View className="absolute right-16 top-12 h-4 w-4 rounded-full bg-clinical-300" />
            <View className="p-5">
              <View className="flex-row items-start justify-between">
                <View className="flex-1">
                  <Text className="font-alexandria text-[10px] text-ink-muted">{t('medicalSummary')}</Text>
                  <Text className="mt-1 font-alexandria-bold text-[22px] text-ink-primary">{t('careJourney')}</Text>
                </View>
                <View className="h-14 w-14 items-center justify-center rounded-[20px] bg-brand-900">
                  <Ionicons name="heart-outline" size={27} color="#FFFFFF" />
                </View>
              </View>

              <View className="mt-7 flex-row items-center">
                <CarePoint
                  icon="medkit-outline"
                  label={t('lastVisit')}
                  value={formatDate(summary.data?.lastVisitDate)}
                  active
                />
                <View className="mx-2 flex-1 flex-row items-center">
                  <View className="h-2 w-2 rounded-full bg-brand-300" />
                  <View className="h-0.5 flex-1 bg-brand-200" />
                  <View className="h-2 w-2 rounded-full bg-clinical-300" />
                </View>
                <CarePoint
                  icon="calendar-outline"
                  label={t('nextFollowUp')}
                  value={formatDate(summary.data?.nextFollowUpDate)}
                />
              </View>
            </View>
          </Surface>

          <View className="flex-row gap-2.5">
            <EmrStat
              icon="people-outline"
              label={t('visits')}
              count={summary.data?.visitsCount ?? 0}
            />
            <EmrStat
              icon="flask-outline"
              label={t('labs')}
              count={summary.data?.labRequestsCount ?? 0}
              accent
            />
            <EmrStat
              icon="medical-outline"
              label={t('prescriptions')}
              count={summary.data?.prescriptionsCount ?? 0}
            />
          </View>

          <SectionHeading title={t('medicalTimeline')} />
          <MedicalMenu summary={summary.data} />

          {(summary.data?.pendingResultsCount ?? 0) > 0 ? (
            <View className="overflow-hidden rounded-[22px] border border-amber-200 bg-amber-50">
              <View className="h-1 bg-warning" />
              <View className="flex-row items-center gap-3 px-4 py-3.5">
                <View className="h-12 w-12 items-center justify-center rounded-[18px] bg-surface">
                  <Ionicons name="cloud-upload-outline" size={24} color="#F29A38" />
                </View>
                <View className="flex-1">
                  <Text className="font-alexandria-semibold text-[13px] text-ink-primary">
                    {t('pendingResults')}
                  </Text>
                  <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">
                    {t('pendingUploadCount', { count: summary.data?.pendingResultsCount ?? 0 })}
                  </Text>
                </View>
                <PrimaryButton
                  title={t('upload')}
                  variant="outline"
                  className="min-h-[42px] px-3"
                  onPress={() => router.push('/pending-results')}
                />
              </View>
            </View>
          ) : null}
        </View>
      </StateView>
    </Screen>
  );
}

function CarePoint({
  icon,
  label,
  value,
  active = false
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <View className="max-w-[118px] items-center">
      <View className={`h-11 w-11 items-center justify-center rounded-[16px] ${active ? 'bg-brand-900' : 'bg-clinical-50'}`}>
        <Ionicons name={icon} size={21} color={active ? '#FFFFFF' : '#20BFA3'} />
      </View>
      <Text className="mt-2 text-center font-alexandria text-[9px] text-ink-muted">{label}</Text>
      <Text className="mt-1 text-center font-alexandria-semibold text-[10px] text-ink-primary">{value}</Text>
    </View>
  );
}

function EmrStat({
  icon,
  label,
  count,
  accent = false
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  count: number;
  accent?: boolean;
}) {
  return (
    <View className={`min-h-[112px] flex-1 justify-between rounded-[22px] border p-3 ${accent ? 'border-clinical-100 bg-clinical-50' : 'border-line bg-surface'}`}>
      <Ionicons name={icon} size={21} color={accent ? '#20BFA3' : '#2D7EC5'} />
      <View>
        <Text className="font-alexandria-bold text-[19px] text-ink-primary">{count}</Text>
        <Text className="mt-1 font-alexandria text-[9px] text-ink-secondary" numberOfLines={1}>{label}</Text>
      </View>
    </View>
  );
}
