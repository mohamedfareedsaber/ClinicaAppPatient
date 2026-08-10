import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import type { EmrSummary } from '@/api/types';
import { useI18n } from '@/i18n';

type IconName = keyof typeof Ionicons.glyphMap;

export function MedicalMenu({ summary }: { summary?: EmrSummary }) {
  const { t, rtl } = useI18n();
  const items: { title: string; icon: IconName; count?: number; href: string }[] = [
    { title: t('visits'), icon: 'people-outline', count: summary?.visitsCount, href: '/emr/visits' },
    { title: t('labs'), icon: 'flask-outline', count: summary?.labRequestsCount, href: '/emr/requests?type=1' },
    { title: t('prescriptions'), icon: 'medical-outline', count: summary?.prescriptionsCount, href: '/emr/prescriptions' },
    { title: t('radiology'), icon: 'scan-outline', count: summary?.radRequestsCount, href: '/emr/requests?type=2' },
    { title: t('diagnoses'), icon: 'shield-checkmark-outline', href: '/emr/diagnoses' },
    { title: t('followUps'), icon: 'calendar-number-outline', href: '/emr/follow-ups' },
    { title: t('instructions'), icon: 'document-text-outline', href: '/emr/instructions' },
    { title: t('reports'), icon: 'reader-outline', count: summary?.reportsCount, href: '/emr/reports' },
    { title: t('attachments'), icon: 'attach-outline', count: summary?.attachmentsCount, href: '/emr/attachments' }
  ];

  return (
    <View className="overflow-hidden rounded-card border border-line/80 bg-surface p-2">
      {items.map((item, index) => (
        <Pressable
          key={item.href}
          className={`min-h-[62px] flex-row items-center gap-3 rounded-[18px] px-2.5 ${index !== items.length - 1 ? 'border-b border-line/60' : ''}`}
          onPress={() => router.push(item.href as never)}
          accessibilityRole="button"
          accessibilityLabel={item.title}>
          <View className={`h-10 w-10 items-center justify-center rounded-[15px] ${index % 3 === 1 ? 'bg-clinical-50' : 'bg-brand-50'}`}>
            <Ionicons name={item.icon} size={20} color={index % 3 === 1 ? '#20BFA3' : '#2D7EC5'} />
          </View>
          <Text className="flex-1 font-alexandria-medium text-[13px] text-ink-primary">{item.title}</Text>
          {item.count !== undefined ? (
            <View className="min-w-7 rounded-full bg-elevated px-2 py-1">
              <Text className="text-center font-alexandria-semibold text-[11px] text-accent">{item.count}</Text>
            </View>
          ) : null}
          <Ionicons name={rtl ? 'chevron-back' : 'chevron-forward'} size={17} color="#8096AA" />
        </Pressable>
      ))}
    </View>
  );
}
