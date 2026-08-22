import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { catalogService } from '@/api/services';
import { AppIcon } from "@/components/AppIcon";
import type { Doctor } from '@/api/types';
import { PagedFlatList } from '@/components/PagedFlatList';
import {
  AppHeader,
  BookingStepper,
  FormField,
  InitialAvatar,
  Screen,
  SectionHeading
} from '@/components/ui';
import { usePagedQuery } from '@/hooks/usePagedQuery';
import { useI18n } from '@/i18n';
import { localizedName } from '@/lib/format';
import { useBookingStore } from '@/store/booking';

export default function DoctorsScreen() {
  const { t, rtl, language } = useI18n();
  const setDoctor = useBookingStore((state) => state.setDoctor);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [specialtyId, setSpecialtyId] = useState<number | undefined>();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const specialties = useQuery({
    queryKey: ['specialties'],
    queryFn: () => catalogService.specialties(),
    staleTime: 10 * 60_000
  });
  const doctors = usePagedQuery(
    ['doctors', debouncedSearch, specialtyId],
    (page) => catalogService.doctors(page, debouncedSearch || undefined, specialtyId)
  );

  const choose = (doctor: Doctor) => {
    if (!doctor.hasAvailability) return;
    setDoctor(doctor);
    router.push(`/booking/doctor/${doctor.id}`);
  };

  return (
    <Screen scroll={false}>
      <AppHeader title={t('chooseDoctor')} subtitle={t('bookingHelper')} />
      <BookingStepper step={1} />

      <FormField
        value={search}
        onChangeText={setSearch}
        placeholder={t('searchDoctor')}
        icon="search"
        autoCorrect={false}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="my-3 max-h-12"
        contentContainerStyle={{ gap: 8 }}>
        <SpecialtyChip
          label={t('allSpecialties')}
          selected={specialtyId === undefined}
          onPress={() => setSpecialtyId(undefined)}
        />
        {specialties.data?.map((item) => (
          <SpecialtyChip
            key={item.id}
            label={localizedName(item.nameAr, item.nameEn, language)}
            selected={specialtyId === item.id}
            onPress={() => setSpecialtyId(item.id)}
          />
        ))}
      </ScrollView>

      <View className="mb-3 mt-1">
        <SectionHeading title={t('chooseDoctor')} />
      </View>

      <PagedFlatList
        query={doctors}
        keyExtractor={(doctor) => String(doctor.id)}
        renderItem={({ item: doctor }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${localizedName(doctor.nameAr, doctor.nameEn, language)}، ${doctor.specialtyName}`}
            accessibilityState={{ disabled: !doctor.hasAvailability }}
            disabled={!doctor.hasAvailability}
            onPress={() => choose(doctor)}>
            <View
              className={`relative min-h-[116px] overflow-hidden rounded-[26px] border bg-surface p-4 shadow-sm ${
                doctor.hasAvailability ? 'border-line/60' : 'border-line bg-elevated opacity-60'
              }`}>
            <View className={`absolute bottom-0 top-0 w-2 ${doctor.hasAvailability ? 'bg-brand-600' : 'bg-ink-muted'} ${rtl ? 'right-0' : 'left-0'}`} />
            <View className="flex-row items-center gap-3.5 pl-1.5">
              <InitialAvatar name={localizedName(doctor.nameAr, doctor.nameEn, language)} size={58} />
              <View className="flex-1">
                <Text className="font-alexandria-bold text-[16px] text-ink-primary" numberOfLines={1}>
                  {localizedName(doctor.nameAr, doctor.nameEn, language)}
                </Text>
                <Text className="mt-1 font-alexandria-medium text-[11px] text-ink-secondary" numberOfLines={1}>
                  {doctor.specialtyName}
                  {doctor.degreeName ? ` · ${doctor.degreeName}` : ''}
                </Text>
                <View className="mt-2.5 flex-row items-center gap-2">
                  <View className={`h-2.5 w-2.5 rounded-full ${doctor.hasAvailability ? 'bg-clinical-500' : 'bg-danger'}`} />
                  <Text className={`font-alexandria-semibold text-[10px] ${doctor.hasAvailability ? 'text-clinical-700' : 'text-danger'}`}>
                    {doctor.hasAvailability ? t('available') : t('unavailable')}
                  </Text>
                </View>
              </View>
              <View className={`h-11 w-11 items-center justify-center rounded-full ${doctor.hasAvailability ? 'bg-brand-50 border border-brand-100' : 'bg-muted'}`}>
                <AppIcon name={rtl ? 'arrowLeft' : 'arrowRight'} size={19} muted={!doctor.hasAvailability} />
              </View>
            </View>
            </View>
          </Pressable>
        )}
      />
    </Screen>
  );
}

function SpecialtyChip({
  label,
  selected,
  onPress
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}>
      <View
        className={`min-h-[40px] justify-center rounded-full border px-4 ${
          selected ? 'border-brand bg-brand shadow-sm shadow-brand/30' : 'border-line/70 bg-surface'
        }`}>
        <Text className={`font-alexandria-bold text-[11px] ${selected ? 'text-white' : 'text-ink-secondary'}`}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}
