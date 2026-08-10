import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  Text,
  View,
  type ViewToken
} from 'react-native';

import { PrimaryButton, Screen } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useSessionStore } from '@/store/session';

const width = Dimensions.get('window').width;

type IntroPage = {
  title: string;
  body: string;
  icon: keyof typeof Ionicons.glyphMap;
  satellites: [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap];
  colors: [string, string];
};

export default function IntroScreen() {
  const { t, rtl } = useI18n();
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<IntroPage>>(null);
  const markSeen = useSessionStore((state) => state.markOnboardingSeen);
  const pages: IntroPage[] = [
    {
      title: t('introOneTitle'),
      body: t('introOneBody'),
      icon: 'shield-checkmark-outline',
      satellites: ['folder-open-outline', 'document-text-outline', 'pulse-outline'],
      colors: ['#0D2A45', '#2D7EC5']
    },
    {
      title: t('introTwoTitle'),
      body: t('introTwoBody'),
      icon: 'calendar-clear-outline',
      satellites: ['person-outline', 'business-outline', 'time-outline'],
      colors: ['#2D7EC5', '#20BFA3']
    },
    {
      title: t('introThreeTitle'),
      body: t('introThreeBody'),
      icon: 'flask-outline',
      satellites: ['cloud-upload-outline', 'eye-outline', 'checkmark-done-outline'],
      colors: ['#0B5B75', '#20BFA3']
    }
  ];

  const finish = async () => {
    await markSeen();
    router.replace('/(auth)/login');
  };

  const next = () => {
    if (index === pages.length - 1) {
      void finish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<IntroPage>[] }) => {
      const nextIndex = viewableItems[0]?.index;
      if (nextIndex !== null && nextIndex !== undefined) setIndex(nextIndex);
    },
    []
  );

  return (
    <Screen scroll={false} contentClassName="flex-1 px-0 pb-6">
      <View className="z-10 flex-row items-center justify-between px-5 pb-2 pt-3">
        <View className="flex-row items-center gap-2.5">
          <View className="h-12 w-12 items-center justify-center rounded-[18px] border border-line bg-surface">
            <Image
              source={require('../../assets/images/logo.png')}
              className="h-10 w-10"
              resizeMode="contain"
            />
          </View>
          <View>
            <Text className="font-alexandria-bold text-[14px] text-ink-primary">{t('appName')}</Text>
            <Text className="mt-0.5 font-alexandria text-[10px] text-ink-secondary">
              {t('patientPortal')}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('skip')}
          onPress={() => void finish()}
          className="min-h-11 justify-center rounded-[14px] px-3">
          <Text className="font-alexandria-medium text-[11px] text-accent">{t('skip')}</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.title}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ itemVisiblePercentThreshold: 65 }}
        renderItem={({ item, index: pageIndex }) => (
          <View style={{ width }} className="flex-1 justify-center px-5">
            <View className="mb-7">
              <View className="mb-3 flex-row items-center gap-2">
                <View className="h-2 w-2 rounded-full bg-clinical-500" />
                <Text className="font-alexandria-semibold text-[11px] text-accent">
                  0{pageIndex + 1} — 0{pages.length}
                </Text>
              </View>
              <Text className="max-w-[340px] font-alexandria-bold text-[29px] leading-[42px] text-ink-primary">
                {item.title}
              </Text>
              <Text className="mt-3 max-w-[340px] font-alexandria text-[12px] leading-6 text-ink-secondary">
                {item.body}
              </Text>
            </View>

            <IntroVisual page={item} />
          </View>
        )}
      />

      <View className="gap-5 px-5">
        <View className="flex-row items-center justify-between">
          <View className="flex-row gap-2">
            {pages.map((page, pageIndex) => (
              <View
                key={page.title}
                className={`h-1.5 rounded-full ${
                  pageIndex === index ? 'w-10 bg-brand-900' : 'w-2.5 bg-brand-200'
                }`}
              />
            ))}
          </View>
          <Text className="font-alexandria text-[10px] text-ink-muted">{t('healthyDay')}</Text>
        </View>
        <PrimaryButton
          title={index === pages.length - 1 ? t('start') : t('next')}
          icon={rtl ? 'arrow-back' : 'arrow-forward'}
          onPress={next}
        />
      </View>
    </Screen>
  );
}

function IntroVisual({ page }: { page: IntroPage }) {
  return (
    <View className="relative h-[310px] overflow-hidden rounded-bubble border border-brand-100 bg-brand-50">
      <View className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-brand-100/80" />
      <View className="absolute -bottom-24 -left-14 h-60 w-60 rounded-full bg-clinical-100/60" />
      <View className="absolute left-8 top-12 h-3 w-3 rounded-full bg-coral/70" />
      <View className="absolute bottom-12 right-10 h-5 w-5 rounded-full border-4 border-brand-300/60" />

      <View className="flex-1 items-center justify-center">
        <LinearGradient
          colors={page.colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          className="h-32 w-32 items-center justify-center rounded-[42px]"
          style={{
            shadowColor: page.colors[0],
            shadowOffset: { width: 0, height: 18 },
            shadowOpacity: 0.22,
            shadowRadius: 28,
            elevation: 10
          }}>
          <View className="h-[104px] w-[104px] items-center justify-center rounded-[34px] border border-white/20 bg-white/10">
            <Ionicons name={page.icon} size={48} color="#FFFFFF" />
          </View>
        </LinearGradient>

        <Satellite icon={page.satellites[0]} className="absolute left-8 top-16" />
        <Satellite icon={page.satellites[1]} className="absolute right-8 top-24" tone="mint" />
        <Satellite icon={page.satellites[2]} className="absolute bottom-12 left-16" />
      </View>
    </View>
  );
}

function Satellite({
  icon,
  className,
  tone = 'blue'
}: {
  icon: keyof typeof Ionicons.glyphMap;
  className: string;
  tone?: 'blue' | 'mint';
}) {
  return (
    <View
      className={`h-16 w-16 items-center justify-center rounded-[22px] border border-white bg-surface ${className}`}
      style={{
        shadowColor: '#163E68',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.08,
        shadowRadius: 18,
        elevation: 4
      }}>
      <Ionicons name={icon} size={25} color={tone === 'mint' ? '#20BFA3' : '#2D7EC5'} />
    </View>
  );
}
