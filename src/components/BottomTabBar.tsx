import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useI18n } from '@/i18n';
import { useAppTheme } from '@/theme';

type IconName = keyof typeof Ionicons.glyphMap;

export function PersistentBottomNav() {
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { t } = useI18n();
  const theme = useAppTheme();

  const items: {
    label: string;
    icon: IconName;
    outline: IconName;
    href: string;
    selected: boolean;
  }[] = [
    {
      label: t('home'),
      icon: 'home',
      outline: 'home-outline',
      href: '/(tabs)',
      selected: pathname === '/' || pathname === '/index'
    },
    {
      label: t('reservations'),
      icon: 'calendar',
      outline: 'calendar-outline',
      href: '/(tabs)/reservations',
      selected: pathname.startsWith('/reservations') || pathname.startsWith('/booking')
    },
    {
      label: t('medicalRecord'),
      icon: 'folder-open',
      outline: 'folder-open-outline',
      href: '/(tabs)/emr',
      selected:
        pathname === '/emr' ||
        pathname.startsWith('/emr/') ||
        pathname.startsWith('/pending-results') ||
        pathname.startsWith('/upload-result') ||
        pathname.startsWith('/result-preview')
    },
    {
      label: t('account'),
      icon: 'person',
      outline: 'person-outline',
      href: '/(tabs)/profile',
      selected:
        pathname.startsWith('/profile') ||
        pathname.startsWith('/settings') ||
        pathname.startsWith('/developer')
    }
  ];

  return (
    <View
      className="bg-canvas px-4 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 10) }}>
      <View
        className="h-[72px] flex-row items-center rounded-[27px] border border-line/80 bg-surface px-1.5"
        style={{
          shadowColor: theme.dark ? '#000000' : '#163E68',
          shadowOffset: { width: 0, height: -7 },
          shadowOpacity: 0.06,
          shadowRadius: 24,
          elevation: 12
        }}>
        {items.map((item) => (
          <Pressable
            key={item.href}
            className="min-h-[60px] flex-1 items-center justify-center gap-1"
            accessibilityRole="tab"
            accessibilityState={{ selected: item.selected }}
            accessibilityLabel={item.label}
            onPress={() => {
              void Haptics.selectionAsync();
              router.replace(item.href as never);
            }}>
            <View
              className={`h-9 w-12 items-center justify-center rounded-[14px] ${
                item.selected ? 'bg-brand-900' : 'bg-transparent'
              }`}>
              <Ionicons
                name={item.selected ? item.icon : item.outline}
                size={20}
                color={item.selected ? '#FFFFFF' : theme.colors.iconMuted}
              />
            </View>
            <Text
              className={`font-alexandria text-[10px] ${
                item.selected ? 'font-alexandria-semibold text-accent' : 'text-ink-muted'
              }`}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
