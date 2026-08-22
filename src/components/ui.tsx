import { useNetInfo } from '@react-native-community/netinfo';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ScrollViewProps,
  type TextInputProps,
  type ViewStyle
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/errors';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { BrandMark } from '@/components/BrandLoader';
import { PersistentBottomNav } from '@/components/BottomTabBar';
import { DoctorBottomTabBar } from '@/components/DoctorBottomTabBar';
import { useI18n } from '@/i18n';
import { apiMessage } from '@/lib/apiMessage';
import { initials } from '@/lib/format';
import { useDoctorSessionStore } from '@/store/doctor-session';
import { useSessionStore } from '@/store/session';
import { MA3N, useAppTheme } from '@/theme';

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
  const doctorProfile = useDoctorSessionStore((state) => state.profile);
  const showDoctorBottomNav = Boolean(doctorProfile);
  const showPatientBottomNav = Boolean(
    accessToken && !identityConfirmationPending && !doctorProfile
  );
  const content = (
    <View className={`px-5 ${scroll ? 'pb-6' : 'flex-1 pb-3'} ${contentClassName}`}>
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
      {showDoctorBottomNav ? <DoctorBottomTabBar /> : null}
      {showPatientBottomNav ? <PersistentBottomNav /> : null}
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
      className="mx-4 mb-2 flex-row items-center justify-center gap-2 rounded-control border border-warning-100 bg-warning-50 px-3 py-2">
      <AppIcon name="cloudOff" size={17} color={theme.colors.warning} />
      <Text className="font-alexandria-medium text-[12px] text-warning-800">
        {t('offline')}
      </Text>
    </View>
  );
}

export function SignatureBackdrop() {
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      <View className="absolute -right-32 -top-36 h-96 w-96 rounded-full bg-brand-100/40" />
      <View className="absolute -left-28 top-64 h-72 w-72 rounded-full bg-clinical-100/30" />
    </View>
  );
}

export function ClinicHero({
  children,
  className = '',
  style
}: PropsWithChildren<{ className?: string; style?: ViewStyle }>) {
  const theme = useAppTheme();
  return (
    <LinearGradient
      colors={
        theme.dark
          ? ['#0A84FF', '#0056B3', '#003A78']
          : ['#007AFF', '#0056B3', '#004085']
      }
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      className={`relative overflow-hidden rounded-[24px] p-5.5 shadow-md ${className}`}
      style={style}>
      <View
        pointerEvents="none"
        className="absolute -right-16 -top-20 h-52 w-52 rounded-full border-[20px] border-white/10"
      />
      {children}
    </LinearGradient>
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
    <View className="relative z-10 min-h-[64px] flex-row items-center justify-between pb-3 pt-1">
      {back ? (
        <View className="w-11">
          <IconButton
            icon={rtl ? 'arrowRight' : 'arrowLeft'}
            label={t('back')}
            onPress={() => router.back()}
            variant="surface"
          />
        </View>
      ) : (
        <BrandMark size={40} radius={12} />
      )}
      <View className={`flex-1 px-3 ${rtl ? 'items-end' : 'items-start'}`}>
        <Text className="font-alexandria-bold text-[24px] leading-8 text-ink-primary" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-0.5 font-alexandria-medium text-[12px] text-ink-secondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View className="min-w-11 items-end">
        {right ?? (back ? <BrandMark size={34} radius={10} /> : null)}
      </View>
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
      className={`rounded-[22px] border border-line/60 bg-surface p-4.5 ${className}`}
      style={{
        shadowColor: theme.dark ? '#000000' : '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: theme.dark ? 0.3 : 0.03,
        shadowRadius: 8,
        elevation: 1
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
        <Animated.View style={{ opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] }}>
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
  containerStyle
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: AppIconName;
  variant?: 'primary' | 'outline' | 'danger' | 'soft';
  /** @deprecated Use containerStyle instead */
  className?: string;
  containerStyle?: ViewStyle;
}) {
  const theme = useAppTheme();
  const disabledState = Boolean(disabled || loading);
  const variantStyle = primaryButtonVariantStyle(variant, disabledState, theme);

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
      style={({ pressed }) => (pressed ? { opacity: 0.82 } : undefined)}>
      <View style={[styles.primaryButton, variantStyle.container, containerStyle]}>
        {loading ? (
          <ActivityIndicator color={variantStyle.spinnerColor} />
        ) : icon ? (
          <AppIcon name={icon} size={19} color={variantStyle.iconColor} />
        ) : null}
        <Text style={[styles.primaryButtonText, { color: variantStyle.textColor }]}>{title}</Text>
      </View>
    </Pressable>
  );
}

function primaryButtonVariantStyle(
  variant: 'primary' | 'outline' | 'danger' | 'soft',
  disabledState: boolean,
  theme: ReturnType<typeof useAppTheme>
) {
  const brand = theme.colors.brand;
  switch (variant) {
    case 'outline':
      return {
        container: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.line
        },
        textColor: brand,
        iconColor: theme.colors.icon,
        spinnerColor: brand
      };
    case 'danger':
      return {
        container: {
          backgroundColor: theme.dark ? '#421C28' : '#FFF2F4',
          borderColor: theme.dark ? '#5E2736' : '#FFDCE1'
        },
        textColor: theme.colors.danger,
        iconColor: theme.colors.danger,
        spinnerColor: theme.colors.danger
      };
    case 'soft':
      return {
        container: {
          backgroundColor: theme.dark ? '#06315B' : '#E8F4FA',
          borderColor: theme.dark ? '#0A4A73' : '#A7D4E8'
        },
        textColor: brand,
        iconColor: brand,
        spinnerColor: brand
      };
    default:
      return {
        container: {
          backgroundColor: disabledState ? (theme.dark ? '#0F6A96' : '#A7D4E8') : brand,
          borderColor: disabledState ? (theme.dark ? '#0F6A96' : '#A7D4E8') : brand,
          ...(disabledState
            ? {}
            : {
                shadowColor: brand,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.28,
                shadowRadius: 4,
                elevation: 3
              })
        },
        textColor: disabledState ? (theme.dark ? '#7EC8E6' : '#FFFFFF') : '#FFFFFF',
        iconColor: '#FFFFFF',
        spinnerColor: '#FFFFFF'
      };
  }
}

export function IconButton({
  icon,
  onPress,
  label,
  variant = 'surface',
  badge
}: {
  icon: AppIconName;
  onPress: () => void;
  label: string;
  variant?: 'surface' | 'ghost' | 'brand';
  badge?: number;
}) {
  const theme = useAppTheme();
  const shellStyle =
    variant === 'brand'
      ? {
          backgroundColor: theme.colors.brand,
          borderColor: theme.colors.brand,
          shadowColor: theme.colors.brand,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
          elevation: 2
        }
      : variant === 'ghost'
        ? { backgroundColor: 'transparent', borderColor: 'transparent' }
        : {
            backgroundColor: theme.colors.surface,
            borderColor: theme.dark ? theme.colors.line : 'rgba(229,229,234,0.6)'
          };
  return (
    <Pressable
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <View style={[styles.iconButton, shellStyle]}>
        <AppIcon name={icon} size={20} color={variant === 'brand' ? '#FFFFFF' : theme.colors.icon} />
        {badge ? (
          <View style={styles.iconBadge}>
            <Text style={styles.iconBadgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

export function InitialAvatar({ name, size = 48 }: { name?: string; size?: number }) {
  return (
    <View
      className="items-center justify-center rounded-full border border-brand-100 bg-brand-50"
      style={{ width: size, height: size }}>
      <Text className="font-alexandria-bold text-[18px] text-brand">{initials(name)}</Text>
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
    info: 'bg-brand-50 text-brand border-brand-100',
    success: 'bg-clinical-50 text-clinical-700 border-clinical-100',
    warning: 'bg-warning-50 text-warning-700 border-warning-100',
    danger: 'bg-danger-50 text-danger border-danger-100',
    neutral: 'bg-elevated text-ink-secondary border-line'
  }[tone] ?? 'bg-brand-50 text-brand border-brand-100';
  const dotColor = {
    info: 'bg-brand',
    success: 'bg-clinical-500',
    warning: 'bg-warning',
    danger: 'bg-danger',
    neutral: 'bg-ink-muted'
  }[tone] ?? 'bg-brand';
  return (
    <View className={`self-start flex-row items-center gap-1.5 rounded-full border px-3 py-1 ${palette.split(' ')[0]} ${palette.split(' ')[2]}`}>
      <View className={`h-2 w-2 rounded-full ${dotColor}`} />
      <Text className={`font-alexandria-semibold text-[11px] ${palette.split(' ')[1]}`}>{text || '—'}</Text>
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
  icon?: AppIconName;
  keyboardType?: KeyboardTypeOptions;
}) {
  const { rtl } = useI18n();
  const theme = useAppTheme();
  return (
    <View className="gap-1.5">
      {label ? <Text className="font-alexandria-medium text-[12px] text-ink-secondary">{label}</Text> : null}
      <View className={`min-h-[50px] flex-row items-center gap-2.5 rounded-[16px] border bg-surface px-4 ${error ? 'border-danger' : 'border-line/70'}`}>
        {icon ? <AppIcon name={icon} size={19} color={theme.colors.iconMuted} /> : null}
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          keyboardType={keyboardType}
          className="flex-1 font-alexandria text-[14px] text-ink-primary"
          placeholderTextColor={theme.colors.iconMuted}
          textAlign={rtl ? 'right' : 'left'}
          style={{ writingDirection: rtl ? 'rtl' : 'ltr' }}
        />
      </View>
      {error ? <Text className="font-alexandria text-[11px] text-danger px-1">{error}</Text> : null}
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
    <View className="flex-row items-center justify-between my-1">
      <Text className="font-alexandria-bold text-[20px] text-ink-primary">{title}</Text>
      {action}
    </View>
  );
}

export function PastelStat({
  icon,
  label,
  value,
  tone = 'mint',
  onPress
}: {
  icon: AppIconName;
  label: string;
  value?: string | number;
  tone?: 'mint' | 'sky' | 'peach' | 'mist';
  onPress?: () => void;
}) {
  const theme = useAppTheme();
  const palette = {
    mint: { iconBg: 'bg-clinical-500', iconColor: '#FFFFFF' },
    sky: { iconBg: 'bg-brand', iconColor: '#FFFFFF' },
    peach: { iconBg: 'bg-warning', iconColor: '#FFFFFF' },
    mist: { iconBg: 'bg-danger', iconColor: '#FFFFFF' }
  }[tone];
  const inner = (
    <View className="min-h-[124px] justify-between rounded-[22px] border border-line/60 bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <View className={`h-9 w-9 items-center justify-center rounded-[12px] ${palette.iconBg}`}>
          <AppIcon name={icon} size={18} color={palette.iconColor} />
        </View>
        {value !== undefined ? (
          <Text className="font-alexandria-bold text-[26px] text-ink-primary">{value}</Text>
        ) : null}
      </View>
      <View className="mt-3">
        <Text
          className="font-alexandria-semibold text-[13px] text-ink-primary"
          numberOfLines={2}>
          {label}
        </Text>
      </View>
    </View>
  );
  if (!onPress) return <View className="flex-1">{inner}</View>;
  return (
    <Pressable
      style={{ flex: 1 }}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}>
      {({ pressed }) => (
        <Animated.View style={{ opacity: pressed ? 0.82 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }}>
          {inner}
        </Animated.View>
      )}
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  className = 'mb-4'
}: {
  value: T;
  options: { value: T; label: string; icon?: AppIconName }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const theme = useAppTheme();
  return (
    <View className={`flex-row rounded-[16px] bg-muted/70 p-1 ${className}`}>
      {options.map((item) => {
        const selected = value === item.value;
        return (
          <Pressable
            key={item.value}
            style={{ flex: 1 }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(item.value)}>
            <View
              className={`min-h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-[12px] ${
                selected ? 'bg-surface' : 'bg-transparent'
              }`}
              style={
                selected
                  ? {
                      shadowColor: '#000000',
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: theme.dark ? 0.3 : 0.08,
                      shadowRadius: 6,
                      elevation: 2
                    }
                  : undefined
              }>
              {item.icon ? (
                <AppIcon
                  name={item.icon}
                  size={15}
                  color={selected ? theme.colors.icon : theme.colors.iconMuted}
                />
              ) : null}
              <Text
                className={`font-alexandria-bold text-[12px] ${
                  selected ? 'text-ink-primary' : 'text-ink-muted'
                }`}>
                {item.label}
              </Text>
            </View>
          </Pressable>
        );
      })}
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
    const message = apiMessage(error, t);
    const networkLike =
      error instanceof ApiError &&
      (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT');
    return (
      <View className="flex-1 items-center justify-center gap-4 px-8 py-16">
        <View
          className={`h-16 w-16 items-center justify-center rounded-bubble ${
            networkLike ? "bg-warning-50" : "bg-danger-50"
          }`}
        >
          <AppIcon
            name={networkLike ? "wifiOff" : "cloudOff"}
            size={28}
            color={networkLike ? theme.colors.warning : theme.colors.danger}
          />
        </View>
        <Text className="text-center font-alexandria-semibold text-[15px] leading-6 text-ink-primary">
          {message}
        </Text>
        {onRetry ? (
          <PrimaryButton
            title={t('retry')}
            variant="outline"
            onPress={onRetry}
            containerStyle={{ minWidth: 150 }}
          />
        ) : null}
      </View>
    );
  }
  if (empty) {
    return (
      <View className="flex-1 items-center justify-center gap-3 px-8 py-16">
        <View className="h-16 w-16 items-center justify-center rounded-bubble bg-brand-50">
          <AppIcon name="folder" size={28} />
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
          <AppIcon name={done ? 'check' : 'circle'} size={17} color={done ? '#FFFFFF' : theme.colors.iconMuted} />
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

const styles = StyleSheet.create({
  primaryButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 20
  },
  primaryButtonText: {
    fontFamily: 'AlexandriaBold',
    fontSize: 14,
    letterSpacing: 0.1
  },
  iconButton: {
    position: 'relative',
    height: 44,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1
  },
  iconBadge: {
    position: 'absolute',
    right: -2,
    top: -2,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#FF2D55',
    paddingHorizontal: 4
  },
  iconBadgeText: {
    textAlign: 'center',
    fontFamily: 'AlexandriaBold',
    fontSize: 10,
    color: '#FFFFFF'
  }
});
