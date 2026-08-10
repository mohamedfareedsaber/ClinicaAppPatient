import { Ionicons } from '@expo/vector-icons';
import { useNetInfo } from '@react-native-community/netinfo';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ScrollViewProps,
  type TextInputProps
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { PersistentBottomNav } from '@/components/BottomTabBar';
import { useI18n } from '@/i18n';
import { initials } from '@/lib/format';
import { useSessionStore } from '@/store/session';
import { useAppTheme } from '@/theme';

export function Screen({
  children,
  scroll = true,
  refreshing,
  onRefresh,
  contentClassName = '',
  ...scrollProps
}: PropsWithChildren<
  {
    scroll?: boolean;
    refreshing?: boolean;
    onRefresh?: () => void;
    contentClassName?: string;
  } & ScrollViewProps
>) {
  const theme = useAppTheme();
  const accessToken = useSessionStore((state) => state.accessToken);
  const identityConfirmationPending = useSessionStore(
    (state) => state.identityConfirmationPending
  );
  const showBottomNav = Boolean(accessToken && !identityConfirmationPending);
  const content = (
    <View className={`px-5 pb-8 ${scroll ? '' : 'flex-1'} ${contentClassName}`}>
      <SignatureBackdrop />
      {children}
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={['top']}>
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={Boolean(refreshing)}
                onRefresh={onRefresh}
                colors={[theme.colors.brand]}
                tintColor={theme.colors.brand}
              />
            ) : undefined
          }
          {...scrollProps}>
          {content}
        </ScrollView>
      ) : (
        content
      )}
      <ConnectivityBanner />
      {showBottomNav ? <PersistentBottomNav /> : null}
    </SafeAreaView>
  );
}

export function ConnectivityBanner() {
  const network = useNetInfo();
  const { t } = useI18n();
  const theme = useAppTheme();
  const offline =
    network.isConnected === false || network.isInternetReachable === false;

  if (!offline) return null;

  return (
    <View
      accessibilityRole="alert"
      className="mx-4 mb-2 flex-row items-center justify-center gap-2 rounded-control border border-amber-200 bg-amber-50 px-3 py-2">
      <Ionicons name="cloud-offline-outline" size={17} color={theme.colors.warning} />
      <Text className="font-alexandria-medium text-[12px] text-amber-800">
        {t('offline')}
      </Text>
    </View>
  );
}

export function SignatureBackdrop() {
  return (
    <View pointerEvents="none" className="absolute -right-24 -top-32 h-72 w-72 rotate-12 rounded-bubble bg-brand-100/45">
      <View className="absolute -bottom-8 left-2 h-36 w-36 rounded-full border-[22px] border-canvas/70" />
      <View className="absolute bottom-14 right-14 h-5 w-5 rounded-full bg-clinical-300/70" />
    </View>
  );
}

export function AppHeader({
  title,
  subtitle,
  back = true,
  right
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: ReactNode;
}) {
  const { rtl, t } = useI18n();
  return (
    <View className="relative z-10 min-h-[78px] flex-row items-center justify-between pb-3 pt-2">
      <View className="w-12">
        {back ? (
          <IconButton
            icon={rtl ? 'arrow-forward' : 'arrow-back'}
            label={t('back')}
            onPress={() => router.back()}
            variant="ghost"
          />
        ) : null}
      </View>
      <View className={`flex-1 px-2 ${rtl ? 'items-end' : 'items-start'}`}>
        <Text className="font-alexandria-bold text-[22px] leading-8 text-ink-primary">{title}</Text>
        {subtitle ? (
          <Text className="mt-0.5 font-alexandria text-[11px] leading-5 text-ink-secondary">{subtitle}</Text>
        ) : null}
      </View>
      <View className="w-12 items-end">{right}</View>
    </View>
  );
}

export function Surface({
  children,
  className = '',
  onPress,
  accessibilityLabel
}: PropsWithChildren<{
  className?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}>) {
  const theme = useAppTheme();
  const content = (
    <View
      className={`rounded-card border border-line/80 bg-surface p-4.5 ${className}`}
      style={{
        shadowColor: theme.dark ? '#000000' : '#163E68',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.045,
        shadowRadius: 20,
        elevation: 2
      }}>
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}>
      {({ pressed }) => (
        <Animated.View style={{ opacity: pressed ? 0.78 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] }}>
          {content}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
  icon,
  variant = 'primary',
  className = ''
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  variant?: 'primary' | 'outline' | 'danger' | 'soft';
  className?: string;
}) {
  const theme = useAppTheme();
  const disabledState = disabled || loading;
  const palette = {
    primary: disabledState
      ? 'border-brand-100 bg-brand-100'
      : 'border-brand-600 bg-brand-600',
    outline: 'border-brand-300 bg-surface',
    danger: 'border-red-100 bg-red-50',
    soft: 'border-brand-100 bg-brand-50'
  }[variant];
  const textColor = {
    primary: disabledState ? 'text-brand-300' : 'text-white',
    outline: 'text-accent',
    danger: 'text-danger',
    soft: 'text-accent'
  }[variant];

  return (
    <Pressable
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      disabled={disabledState}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabledState, busy: loading }}
      className={`min-h-[56px] flex-row items-center justify-center gap-2 rounded-[18px] border px-5 ${palette} ${className}`}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#FFFFFF' : theme.colors.brand} />
      ) : icon ? (
        <Ionicons name={icon} size={19} color={variant === 'primary' ? '#FFFFFF' : theme.colors.icon} />
      ) : null}
      <Text className={`font-alexandria-semibold text-[13px] tracking-[0.1px] ${textColor}`}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  variant = 'surface',
  badge
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  label: string;
  variant?: 'surface' | 'ghost' | 'brand';
  badge?: number;
}) {
  const theme = useAppTheme();
  const style =
    variant === 'brand'
      ? 'border-brand-600 bg-brand-600'
      : variant === 'ghost'
        ? 'border-transparent bg-transparent'
        : 'border-line bg-surface';
  return (
    <Pressable
      className={`relative h-11 w-11 items-center justify-center rounded-control border ${style}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <Ionicons name={icon} size={22} color={variant === 'brand' ? '#FFFFFF' : theme.colors.icon} />
      {badge ? (
        <View className="absolute -right-0.5 -top-0.5 min-w-[17px] rounded-full bg-clinical-500 px-1 py-0.5">
          <Text className="text-center font-alexandria-bold text-[11px] text-white">{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function InitialAvatar({ name, size = 48 }: { name?: string; size?: number }) {
  return (
    <View
      className="items-center justify-center rounded-[18px] border border-brand-100 bg-brand-50"
      style={{ width: size, height: size }}>
      <Text className="font-alexandria-bold text-[18px] text-accent">{initials(name)}</Text>
    </View>
  );
}

export function StatusBadge({
  text,
  tone = 'info'
}: {
  text?: string;
  tone?: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}) {
  const palette = {
    info: 'bg-brand-50 text-accent',
    success: 'bg-clinical-50 text-clinical-700',
    warning: 'bg-amber-50 text-amber-700',
    danger: 'bg-red-50 text-danger',
    neutral: 'bg-elevated text-ink-secondary'
  }[tone];
  return (
    <View className={`self-start rounded-full px-3 py-1.5 ${palette.split(' ')[0]}`}>
      <Text className={`font-alexandria-semibold text-[12px] ${palette.split(' ')[1]}`}>{text || '—'}</Text>
    </View>
  );
}

export function FormField({
  label,
  error,
  icon,
  keyboardType,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  keyboardType?: KeyboardTypeOptions;
}) {
  const { rtl } = useI18n();
  const theme = useAppTheme();
  return (
    <View className="gap-1.5">
      {label ? <Text className="font-alexandria-medium text-[12px] text-ink-secondary">{label}</Text> : null}
      <View className={`min-h-[56px] flex-row items-center gap-2 rounded-[18px] border bg-surface px-4 ${error ? 'border-danger' : 'border-line'}`}>
        {icon ? <Ionicons name={icon} size={19} color={theme.colors.icon} /> : null}
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          keyboardType={keyboardType}
          className="flex-1 font-alexandria text-[13px] text-ink-primary"
          placeholderTextColor={theme.colors.iconMuted}
          textAlign={rtl ? 'right' : 'left'}
          style={{ writingDirection: rtl ? 'rtl' : 'ltr' }}
        />
      </View>
      {error ? <Text className="font-alexandria text-[11px] text-danger">{error}</Text> : null}
    </View>
  );
}

export function SectionHeading({
  title,
  action
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-2.5">
        <View className="h-2.5 w-2.5 rounded-full bg-clinical-500" />
        <Text className="font-alexandria-semibold text-[17px] text-ink-primary">{title}</Text>
      </View>
      {action}
    </View>
  );
}

export function BookingStepper({ step }: { step: 1 | 2 | 3 | 4 }) {
  const { t } = useI18n();
  const labels = [t('doctor'), t('branch'), t('appointment'), t('confirmation')];
  return (
    <View className="mb-5 rounded-[20px] border border-line bg-surface px-4 py-3.5">
      <View className="flex-row items-center justify-between">
        <Text className="font-alexandria-semibold text-[12px] text-accent">{labels[step - 1]}</Text>
        <Text className="font-alexandria-bold text-[11px] text-ink-muted">{step} / 4</Text>
      </View>
      <View className="mt-3 h-1.5 flex-row overflow-hidden rounded-full bg-muted">
        {labels.map((label, index) => (
          <View
            key={label}
            className={`mr-1 flex-1 rounded-full ${index < step ? 'bg-brand-600' : 'bg-transparent'}`}
          />
        ))}
      </View>
    </View>
  );
}

export function StateView({
  loading,
  error,
  empty,
  emptyText,
  onRetry,
  children
}: PropsWithChildren<{
  loading?: boolean;
  error?: unknown;
  empty?: boolean;
  emptyText?: string;
  onRetry?: () => void;
}>) {
  const { t } = useI18n();
  const theme = useAppTheme();
  if (loading) return <SkeletonList />;
  if (error) {
    const message = error instanceof ApiError ? error.message : t('error');
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8 py-16">
        <View className="h-16 w-16 items-center justify-center rounded-bubble bg-red-50">
          <Ionicons name="cloud-offline-outline" size={30} color={theme.colors.danger} />
        </View>
        <Text className="text-center font-alexandria-semibold text-[15px] text-ink-primary">{message}</Text>
        {onRetry ? <PrimaryButton title={t('retry')} variant="outline" onPress={onRetry} className="min-w-[150px]" /> : null}
      </View>
    );
  }
  if (empty) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-8 py-16">
        <View className="h-16 w-16 items-center justify-center rounded-bubble bg-brand-50">
          <Ionicons name="folder-open-outline" size={31} color={theme.colors.icon} />
        </View>
        <Text className="text-center font-alexandria-semibold text-[15px] text-ink-primary">
          {emptyText ?? t('empty')}
        </Text>
      </View>
    );
  }
  return children;
}

export function SkeletonList() {
  return (
    <View className="gap-3 py-4">
      {[0, 1, 2, 3].map((item) => (
        <View key={item} className="h-24 overflow-hidden rounded-card border border-line/70 bg-surface p-4.5">
          <View className="h-3 w-2/3 rounded-full bg-brand-100" />
          <View className="mt-3 h-2.5 w-1/2 rounded-full bg-muted" />
          <View className="mt-5 h-2.5 w-4/5 rounded-full bg-muted" />
        </View>
      ))}
    </View>
  );
}

export function TimelineStep({
  title,
  subtitle,
  done,
  last = false
}: {
  title: string;
  subtitle?: string;
  done: boolean;
  last?: boolean;
}) {
  const theme = useAppTheme();
  return (
    <View className="flex-row">
      <View className="w-10 items-center">
        <View className={`h-8 w-8 items-center justify-center rounded-full border ${done ? 'border-clinical-500 bg-clinical-500' : 'border-line bg-surface'}`}>
          <Ionicons name={done ? 'checkmark' : 'ellipse-outline'} size={17} color={done ? '#FFFFFF' : theme.colors.iconMuted} />
        </View>
        {!last ? <View className={`min-h-[34px] w-0.5 flex-1 ${done ? 'bg-clinical-500' : 'bg-line'}`} /> : null}
      </View>
      <View className="flex-1 pb-5 pt-1">
        <Text className="font-alexandria-semibold text-[13px] text-ink-primary">{title}</Text>
        {subtitle ? <Text className="mt-1 font-alexandria text-[11px] text-ink-secondary">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
