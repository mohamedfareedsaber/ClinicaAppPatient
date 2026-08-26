import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { emrService } from '@/api/services';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { MedicalFeatured, MedicalMenu } from '@/components/MedicalMenu';
import {
  AppHeader,
  ClinicHero,
  PrimaryButton,
  Screen,
  SectionHeading,
  StateView
} from '@/components/ui';
import { useI18n } from '@/i18n';
import { formatDate } from '@/lib/format';
import { useAppTheme } from '@/theme';

export default function EmrHomeScreen() {
  const { t } = useI18n();
  const theme = useAppTheme();
  const summary = useQuery({ queryKey: ['emr-summary'], queryFn: emrService.summary });

  return (
    <Screen refreshing={summary.isRefetching} onRefresh={() => void summary.refetch()}>
      <AppHeader title={t('medicalRecord')} subtitle={t('medicalTimeline')} back={false} />
      <StateView loading={summary.isLoading} error={summary.error} onRetry={() => void summary.refetch()}>
        <View className="gap-5">
          <ClinicHero>
            <View className="flex-row items-center justify-between">
              <View className="h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/12">
                <AppIcon name="folder" size={20} color="#FFFFFF" />
              </View>
              <View className="mx-3 flex-1 items-center">
                <Text className="text-center font-alexandria-medium text-micro uppercase tracking-wide text-white/70">
                  {t('medicalSummary')}
                </Text>
                <Text className="mt-1 text-center font-alexandria-bold text-[20px] leading-7 text-white">
                  {t('careJourney')}
                </Text>
              </View>
              <View className="h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/12">
                <AppIcon name="heart" size={20} color="#FFFFFF" />
              </View>
            </View>

            {/* Symmetric care timeline strip */}
            <View className="mt-7 flex-row items-center rounded-[20px] border border-white/18 bg-white/10 px-3 py-4">
              <CarePoint
                icon="medkit"
                label={t('lastVisit')}
                value={formatDate(summary.data?.lastVisitDate)}
                active
              />
              <View className="mx-2 flex-1 flex-row items-center">
                <View className="h-2.5 w-2.5 rounded-full bg-white/85" />
                <View className="h-0.5 flex-1 bg-white/30" />
                <View className="h-2.5 w-2.5 rounded-full bg-brand-300" />
              </View>
              <CarePoint
                icon="calendar"
                label={t('nextFollowUp')}
                value={formatDate(summary.data?.nextFollowUpDate)}
              />
            </View>
          </ClinicHero>

          {(summary.data?.pendingResultsCount ?? 0) > 0 ? (
            <View
              className="overflow-hidden rounded-card border border-warning-100"
              style={{
                backgroundColor: theme.dark ? 'rgba(72,48,12,0.55)' : 'rgba(255,247,235,0.92)',
                shadowColor: theme.colors.warning,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.1,
                shadowRadius: 16
              }}>
              <View className="flex-row items-center gap-3.5 px-4 py-4">
                <View className="h-12 w-12 items-center justify-center rounded-full bg-surface">
                  <AppIcon name="upload" size={22} tone="warning" />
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
                  containerStyle={{ minHeight: 42, paddingHorizontal: 14 }}
                  onPress={() => router.push('/pending-results')}
                />
              </View>
            </View>
          ) : null}

          <MedicalFeatured summary={summary.data} />

          <SectionHeading title={t('medicalTimeline')} />
          <MedicalMenu summary={summary.data} />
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
  icon: AppIconName;
  label: string;
  value: string;
  active?: boolean;
}) {
  return (
    <View className="max-w-[118px] items-center">
      <View
        className={`h-12 w-12 items-center justify-center rounded-full border border-white/20 ${
          active ? 'bg-white/20' : 'bg-white/10'
        }`}>
        <AppIcon name={icon} size={20} color="#FFFFFF" />
      </View>
      <Text className="mt-2.5 text-center font-alexandria text-[10px] text-white/70">{label}</Text>
      <Text className="mt-1 text-center font-alexandria-semibold text-[11px] text-white">{value}</Text>
    </View>
  );
}
